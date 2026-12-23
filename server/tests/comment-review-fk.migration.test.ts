import { DataTypes, QueryTypes, Sequelize, type QueryInterface } from 'sequelize';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import migrationModule from '../migrations/20261224-0010-restrict-comment-review-fk.js';

type MigrationModule = {
  up: (queryInterface: QueryInterface) => Promise<void>;
  down: (queryInterface: QueryInterface) => Promise<void>;
};

const migration = migrationModule as unknown as MigrationModule;

describe('20261224-0010 migration', () => {
  let sequelize: Sequelize;
  let qi: QueryInterface;

  const select = <T extends object>(sql: string) =>
    sequelize.query<T>(sql, { type: QueryTypes.SELECT });

  const comments = () =>
    select<{ id: number; parentId: number | null }>(
      'SELECT id, parentId FROM Comments ORDER BY id'
    );

  const reviewFkRules = async () =>
    (await select<{ from: string; on_delete: string }>("PRAGMA foreign_key_list('Comments')"))
      .filter((fk) => fk.from === 'reviewId')
      .map((fk) => fk.on_delete);

  const otherFkRules = async () =>
    (await select<{ from: string; on_delete: string }>("PRAGMA foreign_key_list('Comments')"))
      .filter((fk) => fk.from !== 'reviewId')
      .map((fk) => `${fk.from}:${fk.on_delete}`)
      .sort();

  beforeEach(async () => {
    sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false });
    qi = sequelize.getQueryInterface();
    await sequelize.query('PRAGMA foreign_keys = ON');

    const id = { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true };
    await qi.createTable('Users', { id });
    await qi.createTable('Reviews', { id });
    await qi.createTable('Comments', {
      id,
      reviewId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: 'Reviews', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: { model: 'Users', key: 'id' },
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE',
      },
      content: { type: DataTypes.TEXT, allowNull: false },
      parentId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: { model: 'Comments', key: 'id' },
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE',
      },
    });

    await qi.bulkInsert('Users', [{ id: 1 }]);
    await qi.bulkInsert('Reviews', [{ id: 1 }, { id: 2 }]);
    await qi.bulkInsert('Comments', [{ id: 1, reviewId: 1, userId: 1, content: 'parent' }]);
    await qi.bulkInsert('Comments', [
      { id: 2, reviewId: 1, userId: 1, content: 'reply', parentId: 1 },
    ]);
  });

  afterEach(async () => {
    await sequelize.close();
  });

  it('rejects deleting a review that has comments', async () => {
    await migration.up(qi);

    await expect(sequelize.query('DELETE FROM Reviews WHERE id = 1')).rejects.toMatchObject({
      name: 'SequelizeForeignKeyConstraintError',
    });
    expect(await select('SELECT id FROM Reviews WHERE id = 1')).toHaveLength(1);
    expect(await comments()).toHaveLength(2);
  });

  it('still deletes a review without comments', async () => {
    await migration.up(qi);

    await sequelize.query('DELETE FROM Reviews WHERE id = 2');

    expect(await select('SELECT id FROM Reviews WHERE id = 2')).toHaveLength(0);
  });

  it('keeps comments and reply links through up and down, and restores CASCADE', async () => {
    const before = await comments();

    await migration.up(qi);
    expect(await comments()).toEqual(before);
    expect(await reviewFkRules()).toEqual(['RESTRICT']);
    expect(await otherFkRules()).toEqual(['parentId:SET NULL', 'userId:SET NULL']);

    await migration.down(qi);
    expect(await comments()).toEqual(before);
    expect(await reviewFkRules()).toEqual(['CASCADE']);
  });

});

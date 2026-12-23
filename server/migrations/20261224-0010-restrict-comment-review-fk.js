'use strict';

const CONSTRAINT_NAME = 'fk_comments_review_id';

/**
 * SQLite は制約の付け替えができないため、定義 SQL の該当箇所だけを置き換えてテーブルを作り直します。
 * Sequelize の changeColumn は、他の外部キーの ON DELETE を失うため使いません。
 *
 * @param {import('sequelize').QueryInterface} queryInterface - migration の QueryInterface
 * @param {'RESTRICT' | 'CASCADE'} onDelete - レビュー削除時の動作
 * @returns {Promise<void>}
 */
async function replaceForSqlite(queryInterface, onDelete) {
  const { sequelize } = queryInterface;
  const [[{ sql }]] = await sequelize.query(
    "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'Comments'"
  );
  const createSql = sql
    .replace(/CREATE TABLE .?Comments.?/, 'CREATE TABLE `Comments_new`')
    .replace(/(REFERENCES `Reviews` \(`id`\) ON DELETE )(CASCADE|RESTRICT)/, `$1${onDelete}`);

  // 有効なままだと旧テーブルの削除時に自己参照の SET NULL が働き、返信の parentId が消える
  await sequelize.query('PRAGMA foreign_keys = OFF');
  try {
    await sequelize.query(createSql);
    await sequelize.query('INSERT INTO `Comments_new` SELECT * FROM `Comments`');
    await sequelize.query('DROP TABLE `Comments`');
    await sequelize.query('ALTER TABLE `Comments_new` RENAME TO `Comments`');
  } finally {
    await sequelize.query('PRAGMA foreign_keys = ON');
  }
}

/**
 * Comments.reviewId の外部キーを付け替えます。
 * MySQL の DDL は巻き戻せないため、途中で失敗しても再実行できるように、
 * その時点で存在する外部キーをすべて削除してから追加します。
 *
 * @param {import('sequelize').QueryInterface} queryInterface - migration の QueryInterface
 * @param {'RESTRICT' | 'CASCADE'} onDelete - レビュー削除時の動作
 * @returns {Promise<void>}
 */
async function replaceReviewForeignKey(queryInterface, onDelete) {
  if (queryInterface.sequelize.getDialect() === 'sqlite') {
    await replaceForSqlite(queryInterface, onDelete);
    return;
  }

  const references = await queryInterface.getForeignKeyReferencesForTable('Comments');
  const reviewForeignKeys = references.filter(
    (reference) => reference.columnName === 'reviewId' && reference.constraintName
  );

  for (const foreignKey of reviewForeignKeys) {
    await queryInterface.removeConstraint('Comments', foreignKey.constraintName);
  }

  await queryInterface.addConstraint('Comments', {
    fields: ['reviewId'],
    type: 'foreign key',
    name: CONSTRAINT_NAME,
    references: { table: 'Reviews', field: 'id' },
    onDelete,
    onUpdate: 'CASCADE',
  });
}

module.exports = {
  up: async (queryInterface) => {
    await replaceReviewForeignKey(queryInterface, 'RESTRICT');
  },
  down: async (queryInterface) => {
    await replaceReviewForeignKey(queryInterface, 'CASCADE');
  },
};

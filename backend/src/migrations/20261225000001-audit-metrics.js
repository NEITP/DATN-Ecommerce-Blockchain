'use strict';
module.exports = {
  async up(q, S) {
    const existing = await q.describeTable('blockchainlogs');
    for (const [name, type] of Object.entries({ gasUsed: S.BIGINT, gasPriceWei: S.DECIMAL(30, 0), syncedAt: S.DATE(3) })) {
      if (!existing[name]) await q.addColumn('blockchainlogs', name, { type, allowNull: true });
    }
    for (const [table, name, fields] of [
      ['blockchainlogs', 'idx_log_record_timeline', ['tableName', 'recordId', 'id']],
      ['orderproducts', 'idx_order_reservations', ['paymentStatus', 'statusId', 'createdAt']],
    ]) {
      if (!(await q.showIndex(table)).some(index => index.name === name)) await q.addIndex(table, fields, { name });
    }
  },
  async down(q) {
    await q.removeIndex('orderproducts', 'idx_order_reservations');
    await q.removeIndex('blockchainlogs', 'idx_log_record_timeline');
    for (const col of ['gasUsed', 'gasPriceWei', 'syncedAt']) await q.removeColumn('blockchainlogs', col);
  },
};

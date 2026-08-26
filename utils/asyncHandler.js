// بيلف أي راوت async عشان أي خطأ يروح لمعالج الأخطاء المركزي
// بدل ما نكرر try/catch في كل endpoint
module.exports = function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
};

/**
 * Safari/iOS trước 16 và Chrome/Android WebView trước 99 chưa có roundRect. Thiếu hàm này
 * thì toàn bộ thiệp không vẽ được. Chỉ hỗ trợ một bán kính chung, đúng cách thiệp đang dùng.
 */
export function installRoundRectPolyfill(): void {
  if (
    typeof CanvasRenderingContext2D === 'undefined' ||
    typeof CanvasRenderingContext2D.prototype.roundRect === 'function'
  ) return;
  CanvasRenderingContext2D.prototype.roundRect = function roundRect(x, y, width, height, radii) {
    const requested = typeof radii === 'number' ? radii : 0;
    const radius = Math.min(requested, width / 2, height / 2);
    this.moveTo(x + radius, y);
    this.arcTo(x + width, y, x + width, y + height, radius);
    this.arcTo(x + width, y + height, x, y + height, radius);
    this.arcTo(x, y + height, x, y, radius);
    this.arcTo(x, y, x + width, y, radius);
    this.closePath();
  };
}

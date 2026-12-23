export default function NotFoundPage() {
  return (
    <div className="page-shell">
      <header className="site-header">
        <a className="brand" href="/" aria-label="Scalys - trang chủ">
          <span className="brand__mark" aria-hidden="true">
            S
          </span>
          <span className="brand__text">
            <strong>SCALYS</strong>
            <small>REPTILE HOUSE</small>
          </span>
        </a>
      </header>
      <main className="detail-main">
        <div className="detail-message">
          <span className="detail-message__code">404</span>
          <h1>Không tìm thấy trang</h1>
          <p>Đường dẫn có thể đã thay đổi hoặc chưa chính xác.</p>
          <a href="/">Về trang chủ</a>
        </div>
      </main>
    </div>
  )
}

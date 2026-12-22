export function HomePage() {
  return (
    <div className="mx-auto w-full max-w-(--breakpoint-lg) p-12">
      <h1 className="text-3xl font-bold">TripFlow</h1>
      <p className="mt-4 text-neutral-600">
        Nền tảng bán tour B2C: tư vấn AI → giữ chỗ → đặt cọc VietQR → thanh toán
        cuối. Môi trường pilot Saigontourist (Milestone 1).
      </p>
      <p className="mt-4">
        <a className="underline" href="/login">Đăng nhập</a>
        {" · "}
        <a className="underline" href="/signup">Đăng ký</a>
      </p>
    </div>
  );
}

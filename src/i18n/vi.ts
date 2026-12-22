// Vietnamese-first UI dictionary (#13). All core nav/auth/home strings must
// resolve from here. A future `en` locale mirrors this shape (see
// `Dictionary` type) — components must not hardcode user-facing text.
export const vi = {
  app: {
    name: "TripFlow",
    tagline:
      "Nền tảng bán tour B2C: tư vấn AI → giữ chỗ → đặt cọc VietQR → thanh toán cuối.",
  },
  nav: {
    home: "Trang chủ",
    login: "Đăng nhập",
    signup: "Đăng ký",
    logout: "Đăng xuất",
  },
  home: {
    pilotNote:
      "Môi trường pilot Saigontourist (Milestone 1) — cổng bán tour B2C khép kín Sales → Deposit → Final Payment.",
  },
  auth: {
    noAccountYet: "Chưa có tài khoản?",
    goToSignup: "Đi tới đăng ký",
    forgotPassword: "Quên mật khẩu?",
    resetIt: "Đặt lại mật khẩu",
    alreadyHaveAccount: "Đã có tài khoản?",
    goToLogin: "Đi tới đăng nhập",
    usernameLabel: "Tên người dùng",
    usernameRequired: "Tên người dùng là bắt buộc",
    usernameMinLength: "Tên người dùng phải có ít nhất 6 ký tự",
  },
  common: {
    loading: "Đang tải…",
    save: "Lưu",
    cancel: "Hủy",
    back: "Quay lại",
  },
  errors: {
    unauthenticated: "Bạn cần đăng nhập để thực hiện thao tác này.",
    forbidden: "Bạn không có quyền thực hiện thao tác này.",
    inactiveUser: "Tài khoản đã bị vô hiệu hóa. Liên hệ ADMIN.",
  },
} as const;

export type Dictionary = typeof vi;

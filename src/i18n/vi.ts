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
  catalog: {
    title: "Danh mục tour",
    createTour: "Tạo tour",
    createDeparture: "Tạo lịch khởi hành",
    code: "Mã tour",
    tourTitle: "Tên tour",
    slug: "Slug",
    category: "Loại tour",
    domestic: "Trong nước",
    outbound: "Nước ngoài",
    durationDays: "Số ngày",
    depositPercent: "Đặt cọc (%)",
    holdTtlHours: "Giữ chỗ (giờ)",
    departureDate: "Ngày khởi hành",
    returnDate: "Ngày kết thúc",
    adultPriceVnd: "Giá người lớn (VNĐ)",
    childPriceVnd: "Giá trẻ em (VNĐ)",
    capacity: "Sức chứa",
    seatsHeld: "Đang giữ",
    seatsBooked: "Đã đặt",
    actions: "Thao tác",
    archive: "Lưu trữ",
    saved: "Đã lưu.",
  },
  catalogErrors: {
    tourCode: "Mã tour không hợp lệ (chữ hoa, số, dấu gạch ngang).",
    tourTitle: "Tên tour là bắt buộc.",
    slug: "Slug không hợp lệ (chữ thường, số, dấu gạch ngang).",
    durationDays: "Số ngày phải ≥ 1.",
    depositPercent: "Đặt cọc phải từ 1 đến 100%.",
    holdTtlHours: "Thời gian giữ chỗ phải từ 1 đến 720 giờ.",
    reminderDays: "Ngày nhắc thanh toán không hợp lệ (mỗi giá trị 0–60, không trùng).",
    negativePrice: "Giá không được âm.",
    priceNotInteger: "Giá phải là số nguyên VNĐ.",
    capacity: "Sức chứa phải ≥ 0.",
    capacityBelowBooked: "Không thể giảm sức chứa xuống dưới số ghế đã giữ + đã đặt.",
    returnBeforeDeparture: "Ngày kết thúc phải sau ngày khởi hành.",
    invalidInput: "Dữ liệu không hợp lệ.",
  },
  errors: {
    unauthenticated: "Bạn cần đăng nhập để thực hiện thao tác này.",
    forbidden: "Bạn không có quyền thực hiện thao tác này.",
    inactiveUser: "Tài khoản đã bị vô hiệu hóa. Liên hệ ADMIN.",
  },
} as const;

export type Dictionary = typeof vi;

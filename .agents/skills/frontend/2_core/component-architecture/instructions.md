# Skill: Component Architecture

## 🏛️ Design Principles

### 1. Atomic Design
- **Atoms**: Nút (Button), Input, Typography.
- **Molecules**: Form Field (Label + Input + Error).
- **Organisms**: JobCard, Navbar, Sidebar.
- **Templates/Pages**: Bố cục trang hoàn chỉnh.

### 2. High Performance Patterns
- **Memoization**: Sử dụng `React.memo` cho các component trong danh sách lớn.
- **Composition**: Ưu tiên `children` hoặc `slots` để tránh Prop Drilling.
- **Compound Components**: Pattern cho Tabs, Modal (Parent-Child sharing state).

### 3. Separation of Concerns
- **Presentational**: Chỉ lo hiển thị, nhận props.
- **Container/Logic**: Xử lý logic, kết nối store/API.

window.SUBJECT_BANKS = window.SUBJECT_BANKS || {};
window.SUBJECT_BANKS.toan = {
  id: "toan",
  name: "Toán 8",
  subtitle: "Đa thức, hằng đẳng thức, tứ giác, định lí Thalès, dữ liệu & biểu đồ (KNTT HK1)",
  icon: "📐",
  color: "#2563eb",
  colorSoft: "#eff6ff",
  questions: [
    // EASY (10)
    { level: "easy", topic: "Đơn thức & Đa thức", question: "Trong các biểu thức sau, biểu thức nào là đơn thức?", options: ["3x²y", "x + 2y", "2x² - 1", "x / y"], answer: 0, explanation: "Đơn thức là biểu thức đại số chỉ gồm một số, một biến hoặc tích giữa các số và các biến. Do đó 3x²y là đơn thức." },
    { level: "easy", topic: "Đơn thức & Đa thức", question: "Bậc của đơn thức 5x³y² là bao nhiêu?", options: ["5", "3", "2", "6"], answer: 0, explanation: "Bậc của đơn thức có hệ số khác 0 là tổng số mũ của tất cả các biến: 3 + 2 = 5." },
    { level: "easy", topic: "Đơn thức & Đa thức", question: "Hệ số của đơn thức -7x²y là:", options: ["-7", "7", "2", "3"], answer: 0, explanation: "Phần số của đơn thức -7x²y là -7." },
    { level: "easy", topic: "Hằng đẳng thức", question: "Khai triển (a + b)² bằng biểu thức nào sau đây?", options: ["a² + 2ab + b²", "a² - 2ab + b²", "a² + b²", "a² + ab + b²"], answer: 0, explanation: "Theo hằng đẳng thức bình phương của một tổng: (a + b)² = a² + 2ab + b²." },
    { level: "easy", topic: "Hằng đẳng thức", question: "Hằng đẳng thức hiệu hai bình phương là:", options: ["a² - b² = (a - b)(a + b)", "a² - b² = (a - b)²", "a² + b² = (a + b)(a - b)", "a² - b² = a² - 2ab + b²"], answer: 0, explanation: "Hiệu hai bình phương: a² - b² = (a - b)(a + b)." },
    { level: "easy", topic: "Tứ giác", question: "Tổng số đo bốn góc của một tứ giác bất kì bằng:", options: ["360°", "180°", "270°", "540°"], answer: 0, explanation: "Tổng các góc trong một tứ giác luôn bằng 360°." },
    { level: "easy", topic: "Tứ giác", question: "Tứ giác có bốn cạnh bằng nhau và bốn góc vuông là hình gì?", options: ["Hình vuông", "Hình thoi", "Hình chữ nhật", "Hình bình hành"], answer: 0, explanation: "Hình vuông vừa là hình chữ nhật (bốn góc vuông) vừa là hình thoi (bốn cạnh bằng nhau)." },
    { level: "easy", topic: "Tứ giác", question: "Trong hình bình hành, hai đường chéo có tính chất nào?", options: ["Cắt nhau tại trung điểm của mỗi đường", "Luôn vuông góc với nhau", "Luôn bằng nhau", "Luôn song song với nhau"], answer: 0, explanation: "Hai đường chéo của hình bình hành cắt nhau tại trung điểm của mỗi đường." },
    { level: "easy", topic: "Dữ liệu & Biểu đồ", question: "Biểu đồ nào phù hợp nhất để biểu diễn tỉ lệ phần trăm các thành phần trong một tổng thể?", options: ["Biểu đồ hình quạt tròn", "Biểu đồ đoạn thẳng", "Biểu đồ tranh", "Trục số"], answer: 0, explanation: "Biểu đồ hình quạt tròn dùng để biểu diễn tỉ lệ phần trăm của từng phần so với toàn bộ (tổng là 100%)." },
    { level: "easy", topic: "Định lí Thalès", question: "Đường trung bình của tam giác là đoạn thẳng nối:", options: ["Trung điểm hai cạnh của tam giác", "Một đỉnh và trung điểm cạnh đối diện", "Một đỉnh và chân đường cao", "Hai đỉnh bất kì của tam giác"], answer: 0, explanation: "Đường trung bình của tam giác là đoạn thẳng nối trung điểm hai cạnh của tam giác đó." },

    // MEDIUM (10)
    { level: "medium", topic: "Đơn thức & Đa thức", question: "Thu gọn đa thức P = 3x² - 2x + 5x² + 4x ta được:", options: ["8x² + 2x", "8x² - 2x", "2x² + 2x", "8x² + 6x"], answer: 0, explanation: "Nhóm các hạng tử đồng dạng: (3x² + 5x²) + (-2x + 4x) = 8x² + 2x." },
    { level: "medium", topic: "Đơn thức & Đa thức", question: "Kết quả của phép nhân 2x(3x - 4) là:", options: ["6x² - 8x", "6x² - 4", "5x² - 8x", "6x - 8"], answer: 0, explanation: "2x · 3x - 2x · 4 = 6x² - 8x." },
    { level: "medium", topic: "Hằng đẳng thức", question: "Khai triển biểu thức (2x - 3)² ta được:", options: ["4x² - 12x + 9", "4x² - 6x + 9", "2x² - 12x + 9", "4x² + 12x + 9"], answer: 0, explanation: "(2x - 3)² = (2x)² - 2·2x·3 + 3² = 4x² - 12x + 9." },
    { level: "medium", topic: "Phân tích đa thức", question: "Phân tích đa thức 6x²y - 9xy² thành nhân tử:", options: ["3xy(2x - 3y)", "3x(2xy - 3y²)", "xy(6x - 9y)", "3xy(2x + 3y)"], answer: 0, explanation: "Nhân tử chung lớn nhất là 3xy. Ta có 6x²y - 9xy² = 3xy(2x - 3y)." },
    { level: "medium", topic: "Phân tích đa thức", question: "Phân tích đa thức x² - 16 thành nhân tử:", options: ["(x - 4)(x + 4)", "(x - 4)²", "(x - 8)(x + 8)", "(x + 4)²"], answer: 0, explanation: "x² - 16 = x² - 4² = (x - 4)(x + 4)." },
    { level: "medium", topic: "Tứ giác", question: "Một tứ giác có ba góc lần lượt là 70°, 80°, 110°. Góc thứ tư có số đo là:", options: ["100°", "90°", "110°", "120°"], answer: 0, explanation: "Tổng 4 góc là 360° nên góc thứ tư = 360° - (70° + 80° + 110°) = 360° - 260° = 100°." },
    { level: "medium", topic: "Tứ giác", question: "Hình chữ nhật có hai cạnh liên tiếp là 6 cm và 8 cm. Độ dài mỗi đường chéo là:", options: ["10 cm", "14 cm", "12 cm", "7 cm"], answer: 0, explanation: "Áp dụng định lí Pythagore: d = √(6² + 8²) = √(36 + 64) = √100 = 10 cm." },
    { level: "medium", topic: "Định lí Thalès", question: "Trong tam giác ABC, MN là đường trung bình (M ∈ AB, N ∈ AC). Nếu BC = 14 cm thì MN bằng:", options: ["7 cm", "28 cm", "14 cm", "10 cm"], answer: 0, explanation: "Đường trung bình của tam giác song song với cạnh thứ ba và bằng nửa cạnh đó: MN = 14 / 2 = 7 cm." },
    { level: "medium", topic: "Định lí Thalès", question: "Cho tam giác ABC có DE // BC (D ∈ AB, E ∈ AC). Biết AD = 2 cm, DB = 4 cm, AE = 3 cm. Độ dài EC là:", options: ["6 cm", "4,5 cm", "1,5 cm", "9 cm"], answer: 0, explanation: "Theo định lí Thalès: AD / DB = AE / EC ⇒ 2 / 4 = 3 / EC ⇒ EC = 6 cm." },
    { level: "medium", topic: "Dữ liệu & Biểu đồ", question: "Biểu đồ nào thích hợp nhất để biểu diễn sự thay đổi nhiệt độ trung bình qua các tháng trong năm?", options: ["Biểu đồ đoạn thẳng", "Biểu đồ hình quạt tròn", "Biểu đồ cột đơn phân loại", "Bảng tần số"], answer: 0, explanation: "Biểu đồ đoạn thẳng biểu diễn rõ xu hướng tăng/giảm của một đại lượng theo thời gian." },

    // HARD (10)
    { level: "hard", topic: "Hằng đẳng thức", question: "Tính nhanh giá trị của biểu thức 101² - 99²:", options: ["400", "200", "2", "100"], answer: 0, explanation: "101² - 99² = (101 - 99)(101 + 99) = 2 · 200 = 400." },
    { level: "hard", topic: "Hằng đẳng thức", question: "Giá trị của biểu thức x² - 6x + 9 tại x = 103 là:", options: ["10000", "1000", "10609", "9409"], answer: 0, explanation: "x² - 6x + 9 = (x - 3)² = (103 - 3)² = 100² = 10000." },
    { level: "hard", topic: "Phân tích đa thức", question: "Phân tích đa thức x² - 2xy + y² - 9 thành nhân tử:", options: ["(x - y - 3)(x - y + 3)", "(x - y - 9)(x - y + 1)", "(x + y - 3)(x + y + 3)", "(x - y - 3)²"], answer: 0, explanation: "(x² - 2xy + y²) - 9 = (x - y)² - 3² = (x - y - 3)(x - y + 3)." },
    { level: "hard", topic: "Đơn thức & Đa thức", question: "Rút gọn biểu thức (x + 2)² - (x - 2)² ta được:", options: ["8x", "4x", "2x² + 8", "0"], answer: 0, explanation: "(x² + 4x + 4) - (x² - 4x + 4) = 8x." },
    { level: "hard", topic: "Phân tích đa thức", question: "Tìm x biết x² - 5x = 0:", options: ["x = 0 hoặc x = 5", "x = 5", "x = 0 hoặc x = -5", "x = 1 hoặc x = 5"], answer: 0, explanation: "x(x - 5) = 0 ⇒ x = 0 hoặc x - 5 = 0 ⇒ x = 5." },
    { level: "hard", topic: "Tứ giác", question: "Một hình thoi có độ dài hai đường chéo là 12 cm và 16 cm. Độ dài một cạnh của hình thoi đó là:", options: ["10 cm", "14 cm", "20 cm", "28 cm"], answer: 0, explanation: "Hai đường chéo hình thoi vuông góc và cắt nhau tại trung điểm nên nửa đường chéo là 6 cm và 8 cm. Cạnh hình thoi = √(6² + 8²) = 10 cm." },
    { level: "hard", topic: "Định lí Thalès", question: "Trong tam giác ABC, AD là tia phân giác góc A (D ∈ BC). Biết AB = 6 cm, AC = 9 cm, BC = 10 cm. Độ dài BD là:", options: ["4 cm", "6 cm", "5 cm", "3 cm"], answer: 0, explanation: "Theo tính chất đường phân giác: BD / DC = AB / AC = 6 / 9 = 2 / 3. Mà BD + DC = 10 ⇒ BD = 10 · 2 / (2 + 3) = 4 cm." },
    { level: "hard", topic: "Hằng đẳng thức", question: "Giá trị nhỏ nhất của biểu thức A = x² - 4x + 7 là:", options: ["3", "7", "4", "-3"], answer: 0, explanation: "A = (x² - 4x + 4) + 3 = (x - 2)² + 3 ≥ 3 với mọi x. Dấu bằng xảy ra khi x = 2." },
    { level: "hard", topic: "Đơn thức & Đa thức", question: "Kết quả phép chia đa thức (6x³y² - 9x²y³) : (3x²y²) là:", options: ["2x - 3y", "2xy - 3", "2x² - 3y²", "3x - 2y"], answer: 0, explanation: "6x³y² : 3x²y² = 2x và -9x²y³ : 3x²y² = -3y. Kết quả: 2x - 3y." },
    { level: "hard", topic: "Tứ giác", question: "Hình thang cân ABCD (AB // CD) có góc C = 65°. Số đo góc A là:", options: ["115°", "65°", "125°", "105°"], answer: 0, explanation: "Trong hình thang cân, góc D = góc C = 65°. Vì AB // CD nên góc A + góc D = 180° ⇒ góc A = 180° - 65° = 115°." }
  ]
};

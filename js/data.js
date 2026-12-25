/* ===========================================================
 * DATA — Dữ liệu bài tập, giáo án mẫu, hình ảnh & thông tin
 * =========================================================== */

window.APP_DATA = (function() {
  const APP_VERSION = "0.36";

  const BODY_PARTS = [
    { id: "all", label: "Tất cả" },
    { id: "chest", label: "Ngực" },
    { id: "biceps", label: "Tay trước" },
    { id: "triceps", label: "Tay sau" },
    { id: "back", label: "Lưng" },
    { id: "abs", label: "Bụng / Core" },
    { id: "legs", label: "Chân" },
    { id: "full", label: "Toàn thân & Thăng bằng" },
    { id: "stretch", label: "Giãn cơ & Điều hòa" }
  ];

  const PART_LABEL = Object.fromEntries(BODY_PARTS.map(p => [p.id, p.label]));

  const PHASE_INFO = {
    alert: { label: "Đánh thức", cls: "badge-alert" },
    org: { label: "Tổ chức", cls: "badge-org" },
    calm: { label: "Điều hòa", cls: "badge-calm" }
  };

  const LEVEL_INFO = {
    easy: { label: "Dễ", cls: "badge-easy" },
    mid: { label: "Trung bình", cls: "badge-mid" },
    hard: { label: "Nâng cao", cls: "badge-hard" }
  };

  const PHASE_OPTS = [
    { id: "all", label: "Mọi pha giác quan", icon: "p_all" },
    { id: "alert", label: "1. Đánh thức (Alerting)", icon: "alert" },
    { id: "org", label: "2. Tổ chức (Organising)", icon: "org" },
    { id: "calm", label: "3. Điều hòa (Calming)", icon: "calm" }
  ];

  const LEVEL_OPTS = [
    { id: "all", label: "Mọi cấp độ", icon: "l_all" },
    { id: "easy", label: "Dễ (Làm quen)", icon: "easy" },
    { id: "mid", label: "Trung bình", icon: "mid" },
    { id: "hard", label: "Nâng cao", icon: "hard" }
  ];

  // 30 exercises
  const EXERCISES = [
    { id: "wall_pushup", name: "Chống đẩy vào tường", part: "chest", phase: "org", level: "easy", mode: "reps", defaultSets: 2, defaultValue: 8, rest: 20, svg: "wall_pushup", equip: "Tường phẳng",
      steps: ["Đứng cách tường khoảng 1 sải tay, chân rộng bằng vai.", "Đặt hai lòng bàn tay ngang vai lên tường.", "Gập khuỷu tay đưa ngực lại gần tường, giữ lưng thẳng.", "Đẩy tay về vị trí ban đầu."],
      cue: "Dán 2 hình bàn tay lên tường để trẻ biết rõ vị trí đặt tay và đếm to 1–8 cùng trẻ." },
    { id: "knee_pushup", name: "Chống đẩy quỳ gối", part: "chest", phase: "org", level: "mid", mode: "reps", defaultSets: 2, defaultValue: 6, rest: 25, svg: "knee_pushup", equip: "Thảm tập",
      steps: ["Quỳ gối trên thảm, tay chống rộng hơn vai.", "Giữ thân thẳng từ đầu đến gối.", "Hạ ngực nhẹ nhàng xuống gần thảm.", "Đẩy tay thẳng lên."],
      cue: "Dùng gợi ý hình ảnh: 'Đẩy sàn ra xa' hoặc đặt gối bông dưới ngực làm mốc." },
    { id: "chest_press", name: "Đẩy ngực với chai nước / bóng", part: "chest", phase: "org", level: "easy", mode: "reps", defaultSets: 2, defaultValue: 10, rest: 20, svg: "chest_press", equip: "2 chai nước nhẹ hoặc bóng",
      steps: ["Nằm ngửa trên thảm, co nhẹ gối.", "Hai tay cầm tạ nhẹ/bóng đặt trước ngực.", "Đẩy thẳng hai tay lên trần.", "Hạ chậm về trước ngực."],
      cue: "Nói 'Đẩy lên trời – Hạ về tim' giúp trẻ nhớ nhịp thở và hướng tay." },

    { id: "bicep_curl", name: "Gập tay trước với chai nước", part: "biceps", phase: "org", level: "easy", mode: "reps", defaultSets: 2, defaultValue: 10, rest: 20, svg: "bicep_curl", equip: "2 chai nước nhỏ",
      steps: ["Đứng thẳng, tay thả dọc thân cầm chai nước.", "Ép nhẹ khuỷu tay vào sườn.", "Gập tay đưa chai nước lên gần vai.", "Hạ xuống chậm rãi."],
      cue: "Làm mẫu đối diện trẻ hoặc trước gương để trẻ bắt chước dễ dàng." },
    { id: "bear_crawl", name: "Đi gấu (Bear Crawl)", part: "biceps", phase: "alert", level: "mid", mode: "time", defaultSets: 2, defaultValue: 20, rest: 25, svg: "bear_crawl", equip: "Không gian 3–5m",
      steps: ["Chống tay và mũi chân, nâng nhẹ gối khỏi sàn.", "Di chuyển tay phải và chân trái cùng lúc.", "Đổi bên chậm như chú gấu."],
      cue: "Tác động ép lực sâu (heavy work) rất tốt cho cảm thụ bản thể." },
    { id: "hammer_hold", name: "Giữ tạ nhẹ trước ngực", part: "biceps", phase: "org", level: "easy", mode: "time", defaultSets: 2, defaultValue: 15, rest: 20, svg: "hammer_hold", equip: "2 chai nước / bóng nhỏ",
      steps: ["Đứng thẳng, gập khuỷu góc 90 độ.", "Giữ đồ vật ngang tầm ngực.", "Đếm cùng trẻ trong khi giữ yên."],
      cue: "Tăng sức bền tay trước và cải thiện lực cầm nắm." },

    { id: "chair_dip", name: "Chống tay sau trên ghế", part: "triceps", phase: "org", level: "mid", mode: "reps", defaultSets: 2, defaultValue: 6, rest: 25, svg: "chair_dip", equip: "Ghế vững sát tường",
      steps: ["Ngồi mép ghế sát tường, tay nắm cạnh ghế.", "Nhích mông ra khỏi mép ghế, chân co nhẹ.", "Gập khuỷu hạ thân nhẹ rồi đẩy lên."],
      cue: "Luôn kê ghế sát tường để tránh trượt." },
    { id: "tricep_ext", name: "Đẩy tay sau qua đầu", part: "triceps", phase: "org", level: "easy", mode: "reps", defaultSets: 2, defaultValue: 8, rest: 20, svg: "tricep_ext", equip: "1 chai nước / bóng",
      steps: ["Đứng hoặc ngồi thẳng, tay cầm bóng đưa qua đầu.", "Giữ bắp tay gần tai, gập khuỷu đưa bóng ra sau.", "Đẩy thẳng lên trần."],
      cue: "Hỗ trợ nhẹ khuỷu tay trẻ ở vài lần đầu." },
    { id: "cobra_push", name: "Rắn hổ mang đẩy nhẹ", part: "triceps", phase: "calm", level: "easy", mode: "reps", defaultSets: 2, defaultValue: 6, rest: 20, svg: "cobra_push", equip: "Thảm tập",
      steps: ["Nằm sấp, đặt bàn tay dưới vai.", "Nhấn tay nâng nhẹ ngực lên.", "Giữ 2 giây rồi hạ xuống."],
      cue: "Vừa khỏe tay sau vừa giãn bụng nhẹ cuối buổi." },

    { id: "band_row", name: "Kéo dây kháng lực (Row)", part: "back", phase: "org", level: "mid", mode: "reps", defaultSets: 2, defaultValue: 10, rest: 20, svg: "band_row", equip: "Dây kháng lực nhẹ",
      steps: ["Cố định dây vào điểm vững hoặc phụ huynh giữ.", "Nắm dây thẳng tay phía trước.", "Kéo khuỷu ra sau, ép nhẹ hai bả vai.", "Thả chậm về trước."],
      cue: "Chuyển động kéo (Pull) giúp cải thiện tư thế thẳng lưng." },
    { id: "superman", name: "Tư thế Siêu nhân bay", part: "back", phase: "org", level: "mid", mode: "time", defaultSets: 2, defaultValue: 15, rest: 20, svg: "superman", equip: "Thảm tập",
      steps: ["Nằm sấp duỗi thẳng tay chân.", "Nâng nhẹ ngực, tay và đùi khỏi thảm.", "Giữ tư thế bay rồi hạ xuống."],
      cue: "Hô '3–2–1 Siêu nhân bay!' để tạo hứng thú cho trẻ." },
    { id: "bird_dog", name: "Chó – Chim giữ thăng bằng", part: "back", phase: "org", level: "mid", mode: "reps", defaultSets: 2, defaultValue: 6, rest: 20, svg: "bird_dog", equip: "Thảm tập",
      steps: ["Quỳ 4 điểm trên thảm.", "Duỗi tay phải về trước, chân trái ra sau.", "Giữ 2–3 giây rồi đổi bên."],
      cue: "Rèn phối hợp chéo và giữ ổn định cột sống." },

    { id: "situp", name: "Gập bụng nhẹ (Sit-up)", part: "abs", phase: "org", level: "mid", mode: "reps", defaultSets: 2, defaultValue: 8, rest: 25, svg: "situp", equip: "Thảm tập",
      steps: ["Nằm ngửa, co gối, bàn chân đặt trên thảm.", "Tay đặt trước ngực hoặc vươn tới gối.", "Nâng vai lên khỏi thảm rồi hạ chậm."],
      cue: "Có thể dán 1 sticker ở gối để trẻ vươn tay chạm vào." },
    { id: "plank", name: "Giữ Plank thẳng lưng", part: "abs", phase: "org", level: "hard", mode: "time", defaultSets: 2, defaultValue: 15, rest: 25, svg: "plank", equip: "Thảm tập",
      steps: ["Chống khuỷu dưới vai, duỗi chân thẳng (hoặc hạ gối).", "Giữ thân thẳng, không võng lưng.", "Thở đều theo tiếng đếm đồng hồ."],
      cue: "Bật đồng hồ trực quan để trẻ biết chính xác thời gian còn lại." },
    { id: "dead_bug", name: "Bọ nằm ngửa (Dead Bug)", part: "abs", phase: "org", level: "easy", mode: "reps", defaultSets: 2, defaultValue: 8, rest: 20, svg: "dead_bug", equip: "Thảm tập",
      steps: ["Nằm ngửa, tay giơ thẳng, gối co 90 độ.", "Hạ nhẹ 1 tay qua đầu và duỗi chân đối diện.", "Thu về giữa rồi đổi bên."],
      cue: "Rất an toàn cho lưng dưới và tăng nhận thức cơ thể." },
    { id: "bridge", name: "Cây cầu nâng hông (Bridge)", part: "abs", phase: "org", level: "easy", mode: "reps", defaultSets: 2, defaultValue: 10, rest: 20, svg: "bridge", equip: "Thảm tập",
      steps: ["Nằm ngửa, co gối, tay dọc thân.", "Ấn gót chân nâng hông tạo thành cây cầu.", "Giữ 2 giây rồi hạ xuống chậm."],
      cue: "Cho quả bóng nhỏ lăn dưới 'cây cầu' để tăng tương tác." },

    { id: "squat", name: "Squat đứng lên – ngồi ghế", part: "legs", phase: "org", level: "easy", mode: "reps", defaultSets: 2, defaultValue: 10, rest: 20, svg: "squat", equip: "Ghế thấp",
      steps: ["Đứng chân rộng bằng vai trước ghế.", "Đẩy hông ra sau chạm nhẹ mặt ghế.", "Đứng thẳng dậy, tay đưa trước giữ thăng bằng."],
      cue: "Ghế tạo điểm dừng trực quan giúp bé hiểu động tác rất nhanh." },
    { id: "calf_raise", name: "Nhón gót chân (Calf Raise)", part: "legs", phase: "org", level: "easy", mode: "reps", defaultSets: 2, defaultValue: 12, rest: 15, svg: "calf_raise", equip: "Không cần",
      steps: ["Đứng thẳng, chân rộng bằng hông.", "Nhón cao gót chân lên bằng mũi chân.", "Giữ 1 giây rồi hạ gót chạm sàn."],
      cue: "Nên kết hợp bài giãn cơ bắp chân ở cuối buổi." },
    { id: "crab_walk", name: "Đi cua (Crab Walk)", part: "legs", phase: "alert", level: "mid", mode: "time", defaultSets: 2, defaultValue: 20, rest: 25, svg: "crab_walk", equip: "Không gian 3–5m",
      steps: ["Ngồi sàn, chống tay phía sau, co gối.", "Nâng hông khỏi sàn.", "Di chuyển sang ngang hoặc lùi như chú cua."],
      cue: "Tăng sức mạnh đùi, mông, vai và tay sau." },
    { id: "lunge", name: "Bước khuỵu gối (Lunge nhẹ)", part: "legs", phase: "org", level: "hard", mode: "reps", defaultSets: 2, defaultValue: 6, rest: 25, svg: "lunge", equip: "Sàn chống trượt",
      steps: ["Đứng thẳng, bước 1 chân về trước.", "Hạ nhẹ gối giữ thân thẳng.", "Đẩy chân trước về lại và đổi chân."],
      cue: "Dán 2 miếng màu trên sàn để trẻ biết điểm đặt chân." },

    { id: "jumping_jack", name: "Nhảy Dang Tay (Jumping Jacks)", part: "full", phase: "alert", level: "mid", mode: "reps", defaultSets: 2, defaultValue: 10, rest: 20, svg: "jumping_jack", equip: "Sàn chống trượt",
      steps: ["Đứng thẳng, hai chân khép.", "Bật nhảy mở chân đồng thời vung tay lên đầu.", "Nhảy khép chân hạ tay về cũ."],
      cue: "Nếu trẻ khó phối hợp, tập bước chân sang ngang trước." },
    { id: "march", name: "Hành quân nâng gối", part: "full", phase: "alert", level: "easy", mode: "time", defaultSets: 2, defaultValue: 25, rest: 15, svg: "march", equip: "Không cần",
      steps: ["Bước tại chỗ nâng cao đầu gối.", "Đánh tay ngược chiều chân.", "Thở đều theo nhịp nhạc nhẹ."],
      cue: "Bài khởi động tuyệt vời đánh thức giác quan." },
    { id: "frog_jump", name: "Nhảy ếch vui nhộn", part: "full", phase: "alert", level: "mid", mode: "reps", defaultSets: 2, defaultValue: 6, rest: 25, svg: "frog_jump", equip: "Vòng nhảy / thảm",
      steps: ["Ngồi xổm, tay chạm sàn giữa hai chân.", "Bật nhảy lên trước và đáp êm bằng mũi chân.", "Ngồi xổm lại chuẩn bị lượt kế."],
      cue: "Đặt 3–4 vòng màu trên sàn làm 'lá sen' cho trẻ nhảy qua." },
    { id: "heavy_carry", name: "Bê vật nặng (Carry)", part: "full", phase: "org", level: "easy", mode: "time", defaultSets: 2, defaultValue: 25, rest: 20, svg: "heavy_carry", equip: "Balo sách / bình nước",
      steps: ["Ôm chắc vật nặng vừa sức trước ngực.", "Đi bộ chậm lưng thẳng từ điểm A đến B.", "Đặt vật nhẹ nhàng xuống đích."],
      cue: "Giúp trẻ làm quen việc bê đồ thực tế và giảm căng thẳng giác quan." },
    { id: "balance_line", name: "Đi thăng bằng vạch thẳng", part: "full", phase: "org", level: "easy", mode: "time", defaultSets: 2, defaultValue: 30, rest: 15, svg: "balance_line", equip: "Băng dính màu",
      steps: ["Dán 1 đường thẳng dài 3m trên sàn.", "Giang hai tay sang ngang giữ thăng bằng.", "Bước nối gót dọc theo vạch màu."],
      cue: "Phát triển kỹ năng thăng bằng nền tảng rất quan trọng." },

    { id: "reach_sky", name: "Vươn tay chạm trời", part: "stretch", phase: "calm", level: "easy", mode: "time", defaultSets: 2, defaultValue: 15, rest: 10, svg: "reach_sky", equip: "Không cần",
      steps: ["Đứng thẳng, hít sâu qua mũi.", "Vươn cao hai tay lên đầu.", "Thở ra chậm rãi và hạ tay."],
      cue: "Đếm chậm 1–5 khi vươn tay chạm 'ngôi sao'." },
    { id: "child_pose", name: "Tư thế Em bé thư giãn", part: "stretch", phase: "calm", level: "easy", mode: "time", defaultSets: 2, defaultValue: 25, rest: 10, svg: "child_pose", equip: "Thảm mềm",
      steps: ["Quỳ gối, hạ mông ngồi lên gót chân.", "Cúi gập thân trước, duỗi dài tay.", "Thả lỏng vai và thở chậm."],
      cue: "Giúp trẻ nhanh chóng bình tĩnh khi mệt hoặc quá tải." },
    { id: "cat_cow", name: "Giãn lưng Mèo – Bò", part: "stretch", phase: "calm", level: "easy", mode: "reps", defaultSets: 2, defaultValue: 6, rest: 10, svg: "cat_cow", equip: "Thảm tập",
      steps: ["Chống 4 điểm trên thảm.", "Hít vào võng nhẹ lưng ('bò').", "Thở ra cong lưng cao lên ('mèo')."],
      cue: "Kết hợp giả tiếng mèo/bò để buổi tập vui hơn." },
    { id: "toe_touch", name: "Ngồi chạm mũi chân", part: "stretch", phase: "calm", level: "easy", mode: "time", defaultSets: 2, defaultValue: 20, rest: 10, svg: "toe_touch", equip: "Thảm tập",
      steps: ["Ngồi thẳng, hai chân duỗi trước mặt.", "Vươn tay từ từ về phía mũi chân.", "Giữ mức thoải mái và thở đều."],
      cue: "Kéo giãn gân kheo và bắp chân rất tốt cho trẻ hay đi kiễng." },
    { id: "balloon_breath", name: "Hít thở thổi bong bóng", part: "stretch", phase: "calm", level: "easy", mode: "reps", defaultSets: 2, defaultValue: 5, rest: 10, svg: "balloon_breath", equip: "Không cần / bong bóng",
      steps: ["Ngồi xếp bằng thoải mái.", "Hít sâu bằng mũi như ngửi bông hoa.", "Thở ra dài bằng miệng như thổi bong bóng."],
      cue: "Bài kết thúc chuẩn giúp hạ nhịp tim và ổn định cảm xúc." }
  ];

  // Đường dẫn ảnh động tác tách riêng theo thư mục bé gái & bé trai
  const EX_STRIPS = Object.fromEntries(EXERCISES.map(e => [e.id, `assets/images/girl/${e.id}.webp`]));
  const EX_STRIPS_BOY = Object.fromEntries(EXERCISES.map(e => [e.id, `assets/images/boy/${e.id}.webp`]));
  const EX_MAP = Object.fromEntries(EXERCISES.map(e => [e.id, e]));

  const PRESET_PROGRAMS = [
    { id: "preset_sensory", isPreset: true, name: "Mạch giác quan chuẩn (Sensory Circuit)", age: "4–12 tuổi • Điều hòa & tập trung", desc: "Thứ tự 3 pha NHS: 2 Đánh thức → 2 Tổ chức → 1 Điều hòa.",
      items: [
        { exId: "march", sets: 1, value: 30, rest: 15, note: "Nhạc nhịp vui nhẹ" },
        { exId: "frog_jump", sets: 2, value: 6, rest: 20, note: "Nhảy vào vòng màu" },
        { exId: "balance_line", sets: 2, value: 30, rest: 15, note: "Dang tay giữ thăng bằng" },
        { exId: "wall_pushup", sets: 2, value: 8, rest: 20, note: "Đẩy tường ép lực sâu" },
        { exId: "child_pose", sets: 1, value: 30, rest: 10, note: "Hạ giọng, thở chậm" },
        { exId: "balloon_breath", sets: 1, value: 5, rest: 5, note: "Kết thúc điềm tĩnh" }
      ]
    },
    { id: "preset_fullbody", isPreset: true, name: "Sức mạnh toàn thân tại nhà", age: "6–14 tuổi • Đẩy / Kéo / Squat / Mang", desc: "Phát triển đồng đều Ngực, Tay, Lưng, Bụng, Chân và Giãn cơ.",
      items: [
        { exId: "march", sets: 1, value: 30, rest: 15, note: "Khởi động" },
        { exId: "wall_pushup", sets: 2, value: 8, rest: 20, note: "Ngực" },
        { exId: "band_row", sets: 2, value: 10, rest: 20, note: "Lưng" },
        { exId: "bicep_curl", sets: 2, value: 8, rest: 20, note: "Tay trước" },
        { exId: "tricep_ext", sets: 2, value: 8, rest: 20, note: "Tay sau" },
        { exId: "bridge", sets: 2, value: 10, rest: 20, note: "Bụng / mông" },
        { exId: "squat", sets: 2, value: 10, rest: 20, note: "Chân" },
        { exId: "heavy_carry", sets: 2, value: 25, rest: 20, note: "Bê balo nhẹ" },
        { exId: "toe_touch", sets: 1, value: 25, rest: 10, note: "Giãn cơ" },
        { exId: "balloon_breath", sets: 1, value: 5, rest: 5, note: "Thư giãn" }
      ]
    },
    { id: "preset_young", isPreset: true, name: "Vận động vui (3–7 tuổi – Young Athletes)", age: "3–7 tuổi • Làm quen vận động", desc: "Động tác mô phỏng động vật và trò chơi nhẹ, dễ bắt chước.",
      items: [
        { exId: "jumping_jack", sets: 1, value: 8, rest: 20, note: "Chơi cùng ba mẹ" },
        { exId: "bear_crawl", sets: 2, value: 15, rest: 20, note: "Làm chú gấu" },
        { exId: "crab_walk", sets: 2, value: 15, rest: 20, note: "Làm chú cua" },
        { exId: "balance_line", sets: 2, value: 25, rest: 15, note: "Đi trên cầu vồng" },
        { exId: "cat_cow", sets: 2, value: 6, rest: 10, note: "Mèo và bò" },
        { exId: "reach_sky", sets: 1, value: 15, rest: 5, note: "Hái ngôi sao" }
      ]
    },
    { id: "preset_upper", isPreset: true, name: "Chi trên: Ngực – Tay – Lưng", age: "7–14 tuổi • Lực nắm & vai", desc: "Ổn định đai vai, tăng lực nắm và cải thiện tư thế.",
      items: [
        { exId: "march", sets: 1, value: 25, rest: 15, note: "Làm ấm vai" },
        { exId: "knee_pushup", sets: 2, value: 6, rest: 25, note: "Ngực" },
        { exId: "bicep_curl", sets: 2, value: 10, rest: 20, note: "Tay trước" },
        { exId: "chair_dip", sets: 2, value: 6, rest: 25, note: "Tay sau" },
        { exId: "band_row", sets: 2, value: 10, rest: 20, note: "Lưng trên" },
        { exId: "superman", sets: 2, value: 15, rest: 20, note: "Lưng dưới" },
        { exId: "cobra_push", sets: 1, value: 6, rest: 15, note: "Giãn thân trên" }
      ]
    },
    { id: "preset_lower", isPreset: true, name: "Thân dưới: Bụng – Chân – Thăng bằng", age: "6–14 tuổi • Dáng đi & Core", desc: "Tăng sức mạnh lõi (core), chân và thăng bằng đứng/đi.",
      items: [
        { exId: "frog_jump", sets: 2, value: 6, rest: 20, note: "Bật nhẹ" },
        { exId: "squat", sets: 2, value: 10, rest: 20, note: "Chạm ghế đứng lên" },
        { exId: "calf_raise", sets: 2, value: 12, rest: 15, note: "Cổ chân" },
        { exId: "dead_bug", sets: 2, value: 8, rest: 20, note: "Cơ bụng" },
        { exId: "bridge", sets: 2, value: 10, rest: 20, note: "Mông & đùi sau" },
        { exId: "balance_line", sets: 2, value: 30, rest: 15, note: "Đi thẳng nối gót" },
        { exId: "toe_touch", sets: 2, value: 20, rest: 10, note: "Giãn gân kheo" }
      ]
    },
    { id: "preset_calm", isPreset: true, name: "Điều hòa & Thư giãn trước giờ học", age: "Mọi lứa tuổi • Làm dịu giác quan", desc: "Giảm bồn chồn, tăng khả năng chú ý trước giờ học hoặc ngủ.",
      items: [
        { exId: "wall_pushup", sets: 1, value: 8, rest: 15, note: "Ép cơ sâu" },
        { exId: "reach_sky", sets: 2, value: 15, rest: 10, note: "Vươn dài người" },
        { exId: "cat_cow", sets: 2, value: 6, rest: 10, note: "Cột sống mềm" },
        { exId: "child_pose", sets: 2, value: 25, rest: 10, note: "Thư giãn" },
        { exId: "balloon_breath", sets: 2, value: 5, rest: 5, note: "Thở chậm" }
      ]
    }
  ];

  const INFO_RESEARCH_HTML = '<div class="card" style="padding:16px 18px;">\n      <div class="table-wrap" style="margin-top:0;">\n          <table class="research-table">\n            <thead>\n              <tr>\n                <th>Chương trình / Nghiên cứu</th>\n                <th>Độ tuổi</th>\n                <th>Cấu trúc &amp; Liều lượng</th>\n                <th>Lợi ích chính</th>\n              </tr>\n            </thead>\n            <tbody>\n              <tr>\n                <td><strong>NPDC – Exercise (ECE)</strong><br><span class="muted-note">Mỹ</span></td>\n                <td>3–14 tuổi</td>\n                <td>Lịch trực quan + làm mẫu + nhắc nhở + củng cố tích cực.</td>\n                <td>Tăng chú ý, thể lực; giảm hành vi không phù hợp.</td>\n              </tr>\n              <tr>\n                <td><strong>Meta-analysis (Feng et al., 2026)</strong><br><span class="muted-note">Frontiers in Psychiatry</span></td>\n                <td>Trẻ ASD</td>\n                <td>&le; 1.440 phút (~8–12 tuần, 2–3 buổi/tuần).</td>\n                <td>Tốt cả thăng bằng (SMD 0.85), di chuyển (0.94), kiểm soát vật (0.83).</td>\n              </tr>\n              <tr>\n                <td><strong>10 thử nghiệm RCT (2026)</strong><br><span class="muted-note">256 trẻ &le; 12 tuổi</span></td>\n                <td>&le; 12 tuổi</td>\n                <td>Tập đều đặn theo lịch tốt hơn tập dồn.</td>\n                <td>Vận động tổng (1.58), thăng bằng (1.73), di chuyển (1.34).</td>\n              </tr>\n              <tr>\n                <td><strong>Kháng lực ASD (2026)</strong><br><span class="muted-note">MDPI &amp; PMC12860850</span></td>\n                <td>9–11+ tuổi</td>\n                <td>12 tuần: <strong>Squat, Đẩy, Kéo, Mang</strong>.</td>\n                <td>Tăng lực thân dưới, lực nắm và đi bộ chức năng.</td>\n              </tr>\n              <tr>\n                <td><strong>Special Olympics Young Athletes</strong><br><span class="muted-note">Quốc tế</span></td>\n                <td>2–10 tuổi</td>\n                <td>3 buổi/tuần, trò chơi vận động từ dễ đến khó.</td>\n                <td>Phát triển kỹ năng nhanh hơn gấp đôi nhóm đối chứng.</td>\n              </tr>\n              <tr>\n                <td><strong>Sensory Circuits</strong><br><span class="muted-note">NHS UK</span></td>\n                <td>Mọi lứa tuổi</td>\n                <td><strong>2 Đánh thức &rarr; 2 Tổ chức &rarr; 1 Điều hòa</strong>.</td>\n                <td>Ổn định giác quan, sẵn sàng tập trung học tập.</td>\n              </tr>\n              <tr>\n                <td><strong>Đề tài TDTT Việt Nam (2022)</strong><br><span class="muted-note">Tổng cục TDTT</span></td>\n                <td>6–10 tuổi</td>\n                <td>Bài tập thể chất có cấu trúc phục hồi chức năng.</td>\n                <td>Phù hợp gia đình, trường chuyên biệt Việt Nam.</td>\n              </tr>\n            </tbody>\n          </table>\n        </div>\n    </div>';

  const INFO_PRINCIPLES_HTML = '<div class="card" style="padding:18px 20px;">\n      <div class="phase-strip" style="margin-top:0;">\n          <div class="phase-box alert">\n            <h4>1. Đánh thức (Alerting)</h4>\n            <p>Nhảy tại chỗ, đi gấu, đi cua, nhảy ếch, hành quân nâng gối.</p>\n          </div>\n          <div class="phase-box org">\n            <h4>2. Tổ chức (Organising)</h4>\n            <p>Đẩy tường, kéo dây, squat ghế, plank, đi vạch thẳng, bê vật nặng.</p>\n          </div>\n          <div class="phase-box calm">\n            <h4>3. Điều hòa (Calming)</h4>\n            <p>Vươn chạm trời, tư thế em bé, mèo-bò, chạm mũi chân, thở bong bóng.</p>\n          </div>\n        </div>\n    \n      <div class="safety-inline-block">\n        <h4><svg class="ico ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" style="color:var(--mono-ico);"><path d="M12 2l8 4v6c0 5-3.4 9.7-8 11-4.6-1.3-8-6-8-11V6l8-4z"/><path d="M12 8v4M12 16h.01"/></svg>Lưu ý an toàn khi tập</h4>\n        <ul style="margin:0;padding-left:20px;font-size:14px;color:var(--text);line-height:1.75;">\n          <li>Luôn giám sát trẻ trong suốt buổi tập, chuẩn bị thảm chống trượt.</li>\n          <li>Không ép buộc khi trẻ mệt hoặc quá tải giác quan; cho trẻ nghỉ ngắn.</li>\n          <li>Tham khảo ý kiến bác sĩ/chuyên viên vật lý trị liệu nếu có bệnh lý cơ xương khớp.</li>\n        </ul>\n      </div>\n    </div>';

  return {
    APP_VERSION,
    BODY_PARTS,
    PART_LABEL,
    PHASE_INFO,
    LEVEL_INFO,
    PHASE_OPTS,
    LEVEL_OPTS,
    EX_STRIPS,
    EX_STRIPS_BOY,
    EXERCISES,
    EX_MAP,
    PRESET_PROGRAMS,
    INFO_RESEARCH_HTML,
    INFO_PRINCIPLES_HTML
  };
})();

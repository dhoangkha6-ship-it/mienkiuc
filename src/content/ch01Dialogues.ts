import type { NPCDialogueTree } from '../systems/DialogueEngine';

export const CH01_DIALOGUE_TREES: NPCDialogueTree[] = [
  // 1. Cô Lan Hương — Quest 1: Bí mật năm lối đi
  {
    npcId: 'npc_lan_huong',
    entryRules: [
      { nodeId: 'completed_greeting', condition: { questId: 'q01_bi_mat_nam_loi_di', questStatusIn: ['completed'] } },
      { nodeId: 'ready_submit', condition: { questId: 'q01_bi_mat_nam_loi_di', questStatusIn: ['ready_to_submit'] } },
      { nodeId: 'active_hint', condition: { questId: 'q01_bi_mat_nam_loi_di', questStatusIn: ['active', 'evidence_collected'] } },
      { nodeId: 'repeat_not_started', condition: { minTalkCount: 1 } },
      { nodeId: 'first_greeting' },
    ],
    nodes: {
      first_greeting: {
        id: 'first_greeting',
        authenticityLevel: 'fictional_gameplay',
        lines: [
          'Chào em! Cô là Lan Hương, hướng dẫn viên tại Hoàng thành Huế. Phía trước là Ngọ Môn — cổng chính phía Nam uy nghi của Đại Nội.',
          'Em có muốn nhận nhiệm vụ đầu tiên: "Bí mật năm lối đi" để ghi chép về Ngọ Môn và Lầu Ngũ Phụng vào Sổ tay Thực địa không?',
        ],
        choices: [
          {
            id: 'accept_q1',
            label: 'Dạ có! Em nhận nhiệm vụ "Bí mật năm lối đi".',
            nextNodeId: 'quest_accepted',
            action: { type: 'start_quest', questId: 'q01_bi_mat_nam_loi_di' },
          },
          { id: 'ask_ngomon', label: 'Cô ơi, vì sao Ngọ Môn lại có tới 5 lối đi ạ?', nextNodeId: 'explain_five_gates' },
          { id: 'explore_first', label: 'Để em dạo quanh một lát rồi quay lại nhận nhiệm vụ ạ.', nextNodeId: null },
        ],
      },
      repeat_not_started: {
        id: 'repeat_not_started',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Chào em quay lại! Em sẵn sàng nhận nhiệm vụ "Bí mật năm lối đi" chưa nào?'],
        choices: [
          {
            id: 'accept_q1_repeat',
            label: 'Dạ, em nhận nhiệm vụ ngay bây giờ ạ!',
            nextNodeId: 'quest_accepted',
            action: { type: 'start_quest', questId: 'q01_bi_mat_nam_loi_di' },
          },
          { id: 'later_repeat', label: 'Để em xem thêm xung quanh đã cô nhé.', nextNodeId: null },
        ],
      },
      explain_five_gates: {
        id: 'explain_five_gates',
        authenticityLevel: 'verified',
        citations: [
          { code: 'SRC-02', label: 'Trung tâm Bảo tồn Di tích Cố đô Huế' },
          { code: 'SRC-04', label: 'Phan Thuận An — Kinh thành Huế' },
        ],
        lines: [
          'Thời vua Minh Mạng (1833), 5 lối đi Ngọ Môn được quy định rõ ràng: cửa giữa dành riêng cho Vua, 2 cửa bên cho quan văn – võ, và 2 cửa vòm ở hai cánh cho binh lính, voi ngựa.',
        ],
        choices: [
          {
            id: 'accept_after_info',
            label: 'Thú vị quá! Em nhận nhiệm vụ "Bí mật năm lối đi" luôn ạ.',
            nextNodeId: 'quest_accepted',
            action: { type: 'start_quest', questId: 'q01_bi_mat_nam_loi_di' },
          },
          { id: 'close_info', label: 'Cảm ơn cô, em sẽ đi xem tận mắt các cửa này!', nextNodeId: null },
        ],
      },
      quest_accepted: {
        id: 'quest_accepted',
        authenticityLevel: 'fictional_gameplay',
        lines: [
          'Tuyệt lắm! Để hoàn thành "Bí mật năm lối đi", em hãy: (1) Quan sát cổng Ngọ Môn [E], (2) Chụp ảnh Ngọ Môn bằng phím [C], và (3) Hỏi Anh Minh Quân về 9 bộ mái Lầu Ngũ Phụng nhé!',
        ],
        choices: [{ id: 'go_explore', label: 'Em xuất phát ngay đây!', nextNodeId: null }],
      },
      active_hint: {
        id: 'active_hint',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Hành trình thực địa của em tiến triển tốt lắm! {HINT:q01_bi_mat_nam_loi_di}'],
        choices: [
          { id: 'ask_again_gates', label: 'Cô nhắc lại giúp em ý nghĩa 5 cửa Ngọ Môn nhé.', nextNodeId: 'explain_five_gates_short' },
          { id: 'continue_quest', label: 'Dạ em nhớ rồi, cảm ơn cô!', nextNodeId: null },
        ],
      },
      explain_five_gates_short: {
        id: 'explain_five_gates_short',
        authenticityLevel: 'verified',
        citations: [{ code: 'SRC-02', label: 'Trung tâm Bảo tồn Di tích Cố đô Huế' }],
        lines: ['Cửa giữa cho Vua, 2 cửa bên cho quan văn – võ, và 2 cửa nách hình vòm cho binh lính, voi ngựa. Em có thể nhấn [J] mở Sổ tay Thực địa xem tiến độ từng mục tiêu nhé!'],
        choices: [{ id: 'ok_short', label: 'Dạ, em cảm ơn cô!', nextNodeId: null }],
      },
      ready_submit: {
        id: 'ready_submit',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Em đã quan sát Ngọ Môn, chụp ảnh tư liệu và trao đổi cùng Anh Minh Quân đầy đủ rồi! Em sẵn sàng tổng kết nhiệm vụ "Bí mật năm lối đi" chưa?'],
        choices: [
          {
            id: 'submit_q1',
            label: 'Báo cáo hoàn thành nhiệm vụ "Bí mật năm lối đi"',
            nextNodeId: 'quest_done_reply',
            action: { type: 'complete_quest', questId: 'q01_bi_mat_nam_loi_di' },
          },
        ],
      },
      quest_done_reply: {
        id: 'quest_done_reply',
        authenticityLevel: 'verified',
        citations: [{ code: 'SRC-02', label: 'Trung tâm Bảo tồn Di tích Cố đô Huế' }],
        lines: [
          'Chúc mừng em! Việc phân chia 5 lối đi cùng mái hoàng lưu ly (giữa) và thanh lưu ly (hai bên) thể hiện rõ trật tự lễ nghi và thẩm mỹ hài hòa của triều Nguyễn năm 1833.',
          'Hồ sơ Ngọ Môn đã lưu vào Sổ tay Thực địa [J] — và Anh Minh Quân vừa mở khóa nhiệm vụ mới "Dấu vết thời gian" cho em đấy!',
        ],
        choices: [{ id: 'done_ok', label: 'Tuyệt vời! Em sẽ tiếp tục khám phá Hoàng thành!', nextNodeId: null }],
      },
      completed_greeting: {
        id: 'completed_greeting',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Gặp lại nhà thám hiểm xuất sắc của cô! Em đã hoàn thành "Bí mật năm lối đi" — hãy nhấn [J] xem Sổ tay Thực địa để theo dõi 5 nhiệm vụ còn lại nhé!'],
        choices: [{ id: 'comp_bye', label: 'Dạ cảm ơn cô Lan Hương!', nextNodeId: null }],
      },
    },
  },

  // 2. Anh Minh Quân — Quest 4: Dấu vết thời gian (mở khóa sau Quest 1)
  {
    npcId: 'npc_minh_quan',
    entryRules: [
      { nodeId: 'q4_completed', condition: { questId: 'q04_dau_vet_thoi_gian', questStatusIn: ['completed'] } },
      { nodeId: 'q4_ready', condition: { questId: 'q04_dau_vet_thoi_gian', questStatusIn: ['ready_to_submit'] } },
      { nodeId: 'q4_active', condition: { questId: 'q04_dau_vet_thoi_gian', questStatusIn: ['active', 'evidence_collected'] } },
      { nodeId: 'q4_available', condition: { questId: 'q04_dau_vet_thoi_gian', questStatusIn: ['available'] } },
      { nodeId: 'repeat_talk', condition: { minTalkCount: 1 } },
      { nodeId: 'first_talk' },
    ],
    nodes: {
      first_talk: {
        id: 'first_talk',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Chào em! Anh là Minh Quân, đang đo đạc tỷ lệ 9 bộ mái Lầu Ngũ Phụng. Em thử ngước nhìn lên phía trên Ngọ Môn xem có gì đặc biệt nào?'],
        choices: [
          { id: 'ask_roof_color', label: 'Sao mái giữa lại lợp ngói vàng còn mái hai bên lại lợp ngói xanh ạ?', nextNodeId: 'roof_color_fact' },
          { id: 'ask_nine_roofs', label: 'Vì sao gọi là Lầu Ngũ Phụng và có tới 9 bộ mái hả anh?', nextNodeId: 'nine_roofs_fact' },
        ],
      },
      repeat_talk: {
        id: 'repeat_talk',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Chào em! Sau khi em báo cáo xong nhiệm vụ "Bí mật năm lối đi" cho Cô Lan Hương, anh sẽ mở khóa nhiệm vụ "Dấu vết thời gian" cho em nhé!'],
        choices: [
          { id: 'r_color', label: 'Nghe lại về ngói hoàng lưu ly & thanh lưu ly', nextNodeId: 'roof_color_fact' },
          { id: 'r_bye', label: 'Dạ em cảm ơn anh!', nextNodeId: null },
        ],
      },
      roof_color_fact: {
        id: 'roof_color_fact',
        authenticityLevel: 'verified',
        citations: [{ code: 'SRC-02', label: 'Trung tâm Bảo tồn Di tích Cố đô Huế' }],
        lines: ['Mái giữa lợp ngói hoàng lưu ly (vàng) biểu trưng cho Hoàng đế, còn các mái hai bên lợp ngói thanh lưu ly (xanh lục) tạo sự phân bậc trang nghiêm mà vẫn hài hòa với thiên nhiên Huế.'],
        choices: [{ id: 'ok_rc', label: 'Giờ em đã phân biệt được hai loại ngói rồi!', nextNodeId: null }],
      },
      nine_roofs_fact: {
        id: 'nine_roofs_fact',
        authenticityLevel: 'verified',
        citations: [{ code: 'SRC-04', label: 'Phan Thuận An — Kinh thành Huế' }],
        lines: ['Lầu Ngũ Phụng có 2 tầng với 9 bộ mái tách biệt cao thấp nhịp nhàng, nhìn từ xa thanh thoát như dáng chim phượng đang dang cánh!'],
        choices: [{ id: 'ok_nr', label: 'Kiến trúc xưa tinh tế thật ạ!', nextNodeId: null }],
      },
      q4_available: {
        id: 'q4_available',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Chúc mừng em hoàn thành nhiệm vụ Ngọ Môn! Bây giờ em đã sẵn sàng nhận nhiệm vụ "Dấu vết thời gian" để sắp xếp các mốc lịch sử 1805–2016 của Hoàng thành Huế chưa?'],
        choices: [
          {
            id: 'start_q4',
            label: 'Dạ có! Em nhận nhiệm vụ "Dấu vết thời gian".',
            nextNodeId: 'q4_started',
            action: { type: 'start_quest', questId: 'q04_dau_vet_thoi_gian' },
          },
          { id: 'q4_later', label: 'Để em chuẩn bị thêm một lát ạ.', nextNodeId: null },
        ],
      },
      q4_started: {
        id: 'q4_started',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Em hãy tìm hiểu "Nhất thi nhất họa" trong Điện Thái Hòa, đối chiếu năm 1805 & 1833 cùng Bác Trần Lâm, rồi quay lại đây mở thử thách Dòng thời gian nhé!'],
        choices: [{ id: 'q4_go', label: 'Em đi ngay đây!', nextNodeId: null }],
      },
      q4_active: {
        id: 'q4_active',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Nhiệm vụ "Dấu vết thời gian": {HINT:q04_dau_vet_thoi_gian}'],
        choices: [
          {
            id: 'open_timeline_mg',
            label: 'Mở thử thách sắp xếp Dòng thời gian (1805 – 2016)',
            nextNodeId: null,
            action: { type: 'open_minigame', questId: 'q04_dau_vet_thoi_gian', miniGameId: 'timeline_order' },
          },
          { id: 'q4_ok', label: 'Em sẽ đi tìm thêm chứng cứ trước!', nextNodeId: null },
        ],
      },
      q4_ready: {
        id: 'q4_ready',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Em đã thu thập đủ chứng cứ và xếp đúng Dòng thời gian lịch sử rồi! Báo cáo hoàn thành nhiệm vụ "Dấu vết thời gian" nhé!'],
        choices: [
          {
            id: 'finish_q4',
            label: 'Báo cáo hoàn thành "Dấu vết thời gian"',
            nextNodeId: 'q4_done',
            action: { type: 'complete_quest', questId: 'q04_dau_vet_thoi_gian' },
          },
        ],
      },
      q4_done: {
        id: 'q4_done',
        authenticityLevel: 'verified',
        citations: [{ code: 'SRC-01', label: 'UNESCO World Heritage & Memory of the World' }],
        lines: ['Xuất sắc! Dòng thời gian 1805 → 1833 → 1993 → 2016 đã được lưu vào Sổ tay Thực địa [J] của em.'],
        choices: [{ id: 'q4_bye', label: 'Em cảm ơn anh Minh Quân!', nextNodeId: null }],
      },
      q4_completed: {
        id: 'q4_completed',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Gặp lại em rồi! Bản dòng thời gian Hoàng thành Huế em hoàn thiện trong Sổ tay rất chuẩn xác đấy.'],
        choices: [{ id: 'q4_c_bye', label: 'Dạ em chào anh!', nextNodeId: null }],
      },
    },
  },

  // 3. Chú Bảo Sơn — Quest 5: Bảo vệ Hoàng cung
  {
    npcId: 'npc_bao_son',
    entryRules: [
      { nodeId: 'q5_completed', condition: { questId: 'q05_bao_ve_hoang_cung', questStatusIn: ['completed'] } },
      { nodeId: 'q5_ready', condition: { questId: 'q05_bao_ve_hoang_cung', questStatusIn: ['ready_to_submit'] } },
      { nodeId: 'q5_active', condition: { questId: 'q05_bao_ve_hoang_cung', questStatusIn: ['active', 'evidence_collected'] } },
      { nodeId: 'first_greet' },
    ],
    nodes: {
      first_greet: {
        id: 'first_greet',
        authenticityLevel: 'fictional_gameplay',
        lines: [
          'Chào nhà nghiên cứu trẻ! Chú là Bảo Sơn, chuyên gia bảo tồn tại Điện Thái Hòa.',
          'Em có muốn tham gia nhiệm vụ "Bảo vệ Hoàng cung" để kiểm tra ranh giới bảo vệ Ngai Vàng và giải quyết một tình huống trùng tu gỗ cổ thực tế không?',
        ],
        choices: [
          {
            id: 'start_q5',
            label: 'Dạ có! Em nhận nhiệm vụ "Bảo vệ Hoàng cung".',
            nextNodeId: 'q5_started',
            action: { type: 'start_quest', questId: 'q05_bao_ve_hoang_cung' },
          },
          { id: 'ask_preserve', label: 'Chú ơi, bảo tồn gỗ cổ khác gì với sửa nhà bình thường ạ?', nextNodeId: 'explain_preserve' },
        ],
      },
      explain_preserve: {
        id: 'explain_preserve',
        authenticityLevel: 'verified',
        citations: [{ code: 'SRC-02', label: 'Trung tâm Bảo tồn Di tích Cố đô Huế' }],
        lines: ['Nguyên tắc vàng là giữ tối đa yếu tố gốc: dùng gỗ lim tương thích và kỹ thuật sơn son thếp vàng truyền thống, không sơn phủ công nghiệp tùy tiện!'],
        choices: [
          {
            id: 'start_q5_after',
            label: 'Em hiểu rồi! Cho em nhận nhiệm vụ "Bảo vệ Hoàng cung" nhé.',
            nextNodeId: 'q5_started',
            action: { type: 'start_quest', questId: 'q05_bao_ve_hoang_cung' },
          },
          { id: 'close_p', label: 'Cảm ơn chú đã chia sẻ ạ!', nextNodeId: null },
        ],
      },
      q5_started: {
        id: 'q5_started',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Em hãy quan sát ranh giới bảo vệ Ngai Vàng trong Khu tham quan Điện Thái Hòa, rồi mở hồ sơ Quyết định Bảo tồn cùng chú nhé!'],
        choices: [
          {
            id: 'open_cons_now',
            label: 'Mở tình huống Quyết định Bảo tồn Di sản ngay',
            nextNodeId: null,
            action: { type: 'open_minigame', questId: 'q05_bao_ve_hoang_cung', miniGameId: 'conservation_decision' },
          },
          { id: 'q5_go', label: 'Em sẽ đi kiểm tra Khu tham quan trước!', nextNodeId: null },
        ],
      },
      q5_active: {
        id: 'q5_active',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Nhiệm vụ "Bảo vệ Hoàng cung": {HINT:q05_bao_ve_hoang_cung}'],
        choices: [
          {
            id: 'open_cons_mg',
            label: 'Mở tình huống Quyết định Bảo tồn Di sản',
            nextNodeId: null,
            action: { type: 'open_minigame', questId: 'q05_bao_ve_hoang_cung', miniGameId: 'conservation_decision' },
          },
          { id: 'q5_ok', label: 'Dạ em hiểu rồi ạ!', nextNodeId: null },
        ],
      },
      q5_ready: {
        id: 'q5_ready',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Em đã kiểm tra ranh giới bảo vệ và đưa ra phương án trùng tu chuẩn khoa học rồi!'],
        choices: [
          {
            id: 'finish_q5',
            label: 'Báo cáo hoàn thành "Bảo vệ Hoàng cung"',
            nextNodeId: 'q5_done',
            action: { type: 'complete_quest', questId: 'q05_bao_ve_hoang_cung' },
          },
        ],
      },
      q5_done: {
        id: 'q5_done',
        authenticityLevel: 'verified',
        citations: [{ code: 'SRC-02', label: 'Trung tâm Bảo tồn Di tích Cố đô Huế' }],
        lines: ['Tuyệt lắm! Nguyên tắc bảo tồn yếu tố gốc đã được ghi vào Sổ tay Thực địa [J] — em thật sự có tư duy của một chuyên gia bảo tồn trẻ!'],
        choices: [{ id: 'q5_bye', label: 'Em cảm ơn chú Bảo Sơn!', nextNodeId: null }],
      },
      q5_completed: {
        id: 'q5_completed',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Rất vui gặp lại cộng tác viên bảo tồn trẻ! Di sản Huế luôn cần những người trẻ hiểu và trân trọng giá trị nguyên gốc như em.'],
        choices: [{ id: 'q5_c_bye', label: 'Dạ em chào chú ạ!', nextNodeId: null }],
      },
    },
  },

  // 4. Bác Trần Lâm — Quest 3: Không gian quyền lực
  {
    npcId: 'npc_tran_lam',
    entryRules: [
      { nodeId: 'q3_completed', condition: { questId: 'q03_khong_gian_quyen_luc', questStatusIn: ['completed'] } },
      { nodeId: 'q3_ready', condition: { questId: 'q03_khong_gian_quyen_luc', questStatusIn: ['ready_to_submit'] } },
      { nodeId: 'q3_active', condition: { questId: 'q03_khong_gian_quyen_luc', questStatusIn: ['active', 'evidence_collected'] } },
      { nodeId: 'first' },
    ],
    nodes: {
      first: {
        id: 'first',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Chào cháu! Bác là Trần Lâm, giám tuyển sử liệu. Cháu có muốn nhận nhiệm vụ "Không gian quyền lực" để khảo sát trọn vẹn trục Dũng Đạo từ Cầu Trung Đạo tới Ngai Vàng không?'],
        choices: [
          {
            id: 'start_q3',
            label: 'Dạ có! Cháu nhận nhiệm vụ "Không gian quyền lực".',
            nextNodeId: 'q3_started',
            action: { type: 'start_quest', questId: 'q03_khong_gian_quyen_luc' },
          },
          { id: 'ask_steles', label: 'Hai hàng bia đá Văn – Võ giai dùng để làm gì ạ?', nextNodeId: 'steles_fact' },
          { id: 'ask_history', label: 'Điện Thái Hòa được xây dựng từ năm nào ạ?', nextNodeId: 'history_fact' },
        ],
      },
      q3_started: {
        id: 'q3_started',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Cháu hãy quan sát Cầu Trung Đạo, mặt tiền Điện Thái Hòa, rồi bước vào Khu tham quan Điện Thái Hòa quan sát Không gian Ngai Vàng nhé!'],
        choices: [{ id: 'q3_go', label: 'Cháu đi khảo sát ngay ạ!', nextNodeId: null }],
      },
      q3_active: {
        id: 'q3_active',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Nhiệm vụ "Không gian quyền lực": {HINT:q03_khong_gian_quyen_luc}'],
        choices: [
          { id: 'q3_st', label: 'Hỏi thêm về hai mốc 1805 & 1833', nextNodeId: 'history_fact' },
          { id: 'q3_ok', label: 'Dạ cháu nhớ rồi!', nextNodeId: null },
        ],
      },
      q3_ready: {
        id: 'q3_ready',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Cháu đã đi trọn trục Dũng Đạo từ Hồ Thái Dịch vào tới Không gian Ngai Vàng rồi!'],
        choices: [
          {
            id: 'finish_q3',
            label: 'Báo cáo hoàn thành "Không gian quyền lực"',
            nextNodeId: 'q3_done',
            action: { type: 'complete_quest', questId: 'q03_khong_gian_quyen_luc' },
          },
        ],
      },
      q3_done: {
        id: 'q3_done',
        authenticityLevel: 'verified',
        citations: [{ code: 'SRC-03', label: 'Khâm Định Đại Nam Hội Điển Sự Lệ' }],
        lines: ['Rất xuất sắc! Quy hoạch đăng đối trục Nam – Bắc cùng lễ Đại triều đã được lưu vào Sổ tay Thực địa [J] của cháu.'],
        choices: [{ id: 'q3_bye', label: 'Cháu cảm ơn bác Trần Lâm!', nextNodeId: null }],
      },
      q3_completed: {
        id: 'q3_completed',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Chào cháu! Cháu đã hoàn thành "Không gian quyền lực" rồi, nếu cần tra lại mốc 1805 & 1833 thì cứ hỏi bác nhé.'],
        choices: [
          { id: 'r_hist', label: 'Nghe lại mốc 1805 & 1833', nextNodeId: 'history_fact' },
          { id: 'r_close', label: 'Cháu cảm ơn bác ạ!', nextNodeId: null },
        ],
      },
      steles_fact: {
        id: 'steles_fact',
        authenticityLevel: 'verified',
        citations: [{ code: 'SRC-03', label: 'Khâm Định Đại Nam Hội Điển Sự Lệ' }],
        lines: ['Trong lễ Đại triều mùng 1 và ngày rằm âm lịch, các quan đứng xếp hàng đúng phẩm trật khắc trên bia từ Chính nhất phẩm đến Tòng cửu phẩm, chia bên Văn giai và Võ giai.'],
        choices: [{ id: 'ok_st', label: 'Rất ngăn nắp và tôn nghiêm ạ!', nextNodeId: null }],
      },
      history_fact: {
        id: 'history_fact',
        authenticityLevel: 'verified',
        citations: [{ code: 'SRC-03', label: 'Đại Nam Thực Lục' }],
        lines: ['Điện Thái Hòa được vua Gia Long khởi công năm 1805; đến năm 1833 vua Minh Mạng dời và tái thiết quy mô uy nghi hơn trên trục Dũng Đạo.'],
        choices: [{ id: 'ok_hi', label: 'Cháu sẽ ghi hai mốc 1805 và 1833 vào sổ ạ!', nextNodeId: null }],
      },
    },
  },

  // 5. Nghệ nhân Minh Tín — Quest 2: Người thợ cung đình
  {
    npcId: 'npc_minh_tin',
    entryRules: [
      { nodeId: 'q2_completed', condition: { questId: 'q02_nguoi_tho_cung_dinh', questStatusIn: ['completed'] } },
      { nodeId: 'q2_ready', condition: { questId: 'q02_nguoi_tho_cung_dinh', questStatusIn: ['ready_to_submit'] } },
      { nodeId: 'q2_active', condition: { questId: 'q02_nguoi_tho_cung_dinh', questStatusIn: ['active', 'evidence_collected'] } },
      { nodeId: 'first' },
    ],
    nodes: {
      first: {
        id: 'first',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Chào cháu! Ông là Minh Tín, nghệ nhân phục chế gốm và pháp lam Huế. Cháu có muốn nhận nhiệm vụ "Người thợ cung đình" để tìm hiểu ngói lưu ly, pháp lam và khảm sành sứ không?'],
        choices: [
          {
            id: 'start_q2',
            label: 'Dạ có! Cháu nhận nhiệm vụ "Người thợ cung đình".',
            nextNodeId: 'q2_started',
            action: { type: 'start_quest', questId: 'q02_nguoi_tho_cung_dinh' },
          },
          { id: 'ask_phaplam', label: 'Ông ơi, "pháp lam Huế" làm từ chất liệu gì ạ?', nextNodeId: 'phaplam_fact' },
        ],
      },
      q2_started: {
        id: 'q2_started',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Cháu hãy quan sát mẫu Ngói Lưu ly tại Hữu Vu, Bình phong khảm sành sứ tại Tả Vu, rồi quay lại cùng ông phân loại vật liệu cổ nhé!'],
        choices: [
          {
            id: 'open_cer_now',
            label: 'Mở bảng phân loại Vật liệu Thủ công Cung đình',
            nextNodeId: null,
            action: { type: 'open_minigame', questId: 'q02_nguoi_tho_cung_dinh', miniGameId: 'ceramic_matching' },
          },
          { id: 'q2_go', label: 'Cháu đi quan sát thực tế ngay ạ!', nextNodeId: null },
        ],
      },
      q2_active: {
        id: 'q2_active',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Nhiệm vụ "Người thợ cung đình": {HINT:q02_nguoi_tho_cung_dinh}'],
        choices: [
          {
            id: 'open_cer_mg',
            label: 'Mở bảng phân loại Vật liệu Thủ công Cung đình',
            nextNodeId: null,
            action: { type: 'open_minigame', questId: 'q02_nguoi_tho_cung_dinh', miniGameId: 'ceramic_matching' },
          },
          { id: 'q2_ok', label: 'Dạ cháu đi xem tiếp ạ!', nextNodeId: null },
        ],
      },
      q2_ready: {
        id: 'q2_ready',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Cháu đã quan sát đủ mẫu vật liệu và phân loại chuẩn xác như người thợ lành nghề rồi!'],
        choices: [
          {
            id: 'finish_q2',
            label: 'Báo cáo hoàn thành "Người thợ cung đình"',
            nextNodeId: 'q2_done',
            action: { type: 'complete_quest', questId: 'q02_nguoi_tho_cung_dinh' },
          },
        ],
      },
      q2_done: {
        id: 'q2_done',
        authenticityLevel: 'verified',
        citations: [{ code: 'SRC-02', label: 'Trung tâm Bảo tồn Di tích Cố đô Huế' }],
        lines: ['Xuất sắc! Hồ sơ về ngói lưu ly, pháp lam và khảm sành sứ Huế đã được ghi nhận vào Sổ tay Thực địa [J] của cháu.'],
        choices: [{ id: 'q2_bye', label: 'Cháu cảm ơn ông Minh Tín!', nextNodeId: null }],
      },
      q2_completed: {
        id: 'q2_completed',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Chào cháu! Ông rất mừng khi thế hệ trẻ hiểu và trân quý nghề pháp lam, gốm men cổ truyền của Huế.'],
        choices: [{ id: 'q2_c_bye', label: 'Cháu chào ông ạ!', nextNodeId: null }],
      },
      phaplam_fact: {
        id: 'phaplam_fact',
        authenticityLevel: 'verified',
        citations: [{ code: 'SRC-02', label: 'Trung tâm Bảo tồn Di tích Cố đô Huế' }],
        lines: ['Pháp lam dùng cốt đồng mỏng, phủ nhiều lớp men khoáng vật rồi nung ở nhiệt độ cao nên rực rỡ và bền màu hàng trăm năm!'],
        choices: [{ id: 'ok_pl', label: 'Nghề thủ công Huế thật đáng tự hào!', nextNodeId: null }],
      },
    },
  },

  // 6. Cô Thu Hà — Quest 6: Góc nhìn nhà nghiên cứu
  {
    npcId: 'npc_thu_ha',
    entryRules: [
      { nodeId: 'q6_completed', condition: { questId: 'q06_goc_nhin_nha_nghien_cuu', questStatusIn: ['completed'] } },
      { nodeId: 'q6_ready', condition: { questId: 'q06_goc_nhin_nha_nghien_cuu', questStatusIn: ['ready_to_submit'] } },
      { nodeId: 'q6_active', condition: { questId: 'q06_goc_nhin_nha_nghien_cuu', questStatusIn: ['active', 'evidence_collected'] } },
      { nodeId: 'first' },
    ],
    nodes: {
      first: {
        id: 'first',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Chào em! Cô là Thu Hà, du khách mê nhiếp ảnh di sản. Em có muốn nhận nhiệm vụ "Góc nhìn nhà nghiên cứu" để tự tay chụp bộ ảnh đối xứng Cầu Trung Đạo – Điện Thái Hòa và rà soát Sổ tay Thực địa [J] không?'],
        choices: [
          {
            id: 'start_q6',
            label: 'Dạ có! Em nhận nhiệm vụ "Góc nhìn nhà nghiên cứu".',
            nextNodeId: 'q6_started',
            action: { type: 'start_quest', questId: 'q06_goc_nhin_nha_nghien_cuu' },
          },
          { id: 'bye_vis', label: 'Để em ngắm cảnh thêm một lát ạ!', nextNodeId: null },
        ],
      },
      q6_started: {
        id: 'q6_started',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Em hãy đứng trên Cầu Trung Đạo nhấn [C], đứng ở Sân Đại Triều Nghi nhấn [C], rồi mở Sổ tay Thực địa bằng phím [J] kiểm tra lại bộ sưu tập ảnh nhé!'],
        choices: [{ id: 'q6_go', label: 'Em đi chụp ảnh ngay đây!', nextNodeId: null }],
      },
      q6_active: {
        id: 'q6_active',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Nhiệm vụ "Góc nhìn nhà nghiên cứu": {HINT:q06_goc_nhin_nha_nghien_cuu}'],
        choices: [{ id: 'q6_ok', label: 'Cảm ơn gợi ý của cô Thu Hà!', nextNodeId: null }],
      },
      q6_ready: {
        id: 'q6_ready',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Bộ ảnh thực địa đối xứng và Sổ tay Thực địa của em đẹp quá! Báo cáo hoàn thành nhiệm vụ nhé!'],
        choices: [
          {
            id: 'finish_q6',
            label: 'Báo cáo hoàn thành "Góc nhìn nhà nghiên cứu"',
            nextNodeId: 'q6_done',
            action: { type: 'complete_quest', questId: 'q06_goc_nhin_nha_nghien_cuu' },
          },
        ],
      },
      q6_done: {
        id: 'q6_done',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Chúc mừng em! Em đã rèn được tác phong ghi chép thực địa kết hợp nhiếp ảnh tư liệu rất chuyên nghiệp.'],
        choices: [{ id: 'q6_bye', label: 'Em cảm ơn cô Thu Hà!', nextNodeId: null }],
      },
      q6_completed: {
        id: 'q6_completed',
        authenticityLevel: 'fictional_gameplay',
        lines: ['Những bức ảnh em chụp ở Cầu Trung Đạo và Điện Thái Hòa ấn tượng lắm! Em có thể mở [J] xem lại bất cứ lúc nào nhé.'],
        choices: [{ id: 'q6_c_bye', label: 'Dạ em cảm ơn cô!', nextNodeId: null }],
      },
    },
  },
];

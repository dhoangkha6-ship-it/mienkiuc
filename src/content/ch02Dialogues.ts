import type { NPCDialogueTree } from '../systems/DialogueEngine';

export const CH02_DIALOGUE_TREES: NPCDialogueTree[] = [
  {
    npcId: 'npc_ch02_lamhai',
    entryRules: [
      { nodeId: 'q1_completed', condition: { questId: 'q_ch02_01_than_dao', questStatusIn: ['completed'] } },
      { nodeId: 'q1_ready', condition: { questId: 'q_ch02_01_than_dao', questStatusIn: ['ready_to_submit'] } },
      { nodeId: 'q1_active', condition: { questId: 'q_ch02_01_than_dao', questStatusIn: ['active', 'evidence_collected'] } },
      { nodeId: 'q1_intro' },
    ],
    nodes: {
      q1_intro: {
        id: 'q1_intro',
        authenticityLevel: 'verified',
        citations: [{ code: 'SRC-BTDT-MM', label: 'Trung tâm Bảo tồn Di tích Cố đô Huế' }],
        lines: [
          'Chào em! Chào mừng tới Lăng Minh Mạng (Hiếu Lăng) — công trình nổi tiếng với bố cục đối xứng chuẩn mực bậc nhất triều Nguyễn.',
          'Em hãy bắt đầu bằng việc khảo sát Sân Bái Đình và nhà Bi Đình ngay trên trục đường thẳng phía trước nhé!',
        ],
        choices: [
          {
            id: 'accept_ch02_q1',
            label: 'Nhận nhiệm vụ: Trục Thần Đạo đối xứng',
            nextNodeId: 'q1_accepted',
            action: { type: 'start_quest', questId: 'q_ch02_01_than_dao' },
          },
          { id: 'bye_lamhai', label: 'Em sẽ dạo quanh ngắm cảnh trước ạ', nextNodeId: null },
        ],
      },
      q1_accepted: {
        id: 'q1_accepted',
        lines: [
          'Rất tốt! Hãy quan sát hàng tượng đá ở Sân Bái Đình và bia "Thánh Đức Thần Công" trong Bi Đình, rồi quay lại kể cho thầy nghe nhé.',
        ],
        choices: [{ id: 'ok', label: 'Vâng, em đi ngay ạ!', nextNodeId: null }],
      },
      q1_active: {
        id: 'q1_active',
        lines: [
          'Em đang khảo sát trục Thần Đạo rồi đấy! Gợi ý cho em: {{HINT:q_ch02_01_than_dao}}',
        ],
        choices: [{ id: 'ok', label: 'Cảm ơn thầy ạ!', nextNodeId: null }],
      },
      q1_ready: {
        id: 'q1_ready',
        lines: [
          'Em đã thu thập đủ chứng cứ tại Sân Bái Đình và Bi Đình rồi! Đứng từ đây nhìn thẳng vào trong, mọi công trình đều cân xứng hai bên trục Thần Đạo.',
        ],
        choices: [
          {
            id: 'submit_ch02_q1',
            label: 'Nộp kết quả khảo sát Trục Thần Đạo ✓',
            nextNodeId: 'q1_done',
            action: { type: 'complete_quest', questId: 'q_ch02_01_than_dao' },
          },
        ],
      },
      q1_done: {
        id: 'q1_done',
        lines: [
          'Hoàn thành xuất sắc! Em hãy đi tiếp qua Hiển Đức Môn lên Điện Sùng Ân để gặp Cô Ngọc Mai khám phá tiếp nhé.',
        ],
        choices: [{ id: 'ok', label: 'Vâng ạ!', nextNodeId: null }],
      },
      q1_completed: {
        id: 'q1_completed',
        lines: [
          'Ghi chép về Sân Bái Đình và Bi Đình của em đã được lưu vào Sổ tay Điền dã [J]. Chúc em khám phá vui vẻ tại Hiếu Lăng!',
        ],
        choices: [{ id: 'ok', label: 'Cảm ơn thầy Lâm Hải!', nextNodeId: null }],
      },
    },
  },
  {
    npcId: 'npc_ch02_ngocmai',
    entryRules: [
      { nodeId: 'q2_completed', condition: { questId: 'q_ch02_02_thien_nhien', questStatusIn: ['completed'] } },
      { nodeId: 'q2_ready', condition: { questId: 'q_ch02_02_thien_nhien', questStatusIn: ['ready_to_submit'] } },
      { nodeId: 'q2_active', condition: { questId: 'q_ch02_02_thien_nhien', questStatusIn: ['active', 'evidence_collected'] } },
      { nodeId: 'q2_intro' },
    ],
    nodes: {
      q2_intro: {
        id: 'q2_intro',
        authenticityLevel: 'verified',
        citations: [{ code: 'SRC-BTDT-MM', label: 'Trung tâm Bảo tồn Di tích Cố đô Huế' }],
        lines: [
          'Chào em! Ở Lăng Minh Mạng, kiến trúc không hề lấn át thiên nhiên mà hòa quyện cùng rừng thông và Hồ Trừng Minh.',
          'Em có muốn khảo sát Điện Sùng Ân, lên ngắm Minh Lâu và chụp một bức ảnh điền dã [C] để lưu vào sổ tay không?',
        ],
        choices: [
          {
            id: 'accept_ch02_q2',
            label: 'Nhận nhiệm vụ: Hòa điệu Kiến trúc và Thiên nhiên',
            nextNodeId: 'q2_accepted',
            action: { type: 'start_quest', questId: 'q_ch02_02_thien_nhien' },
          },
          { id: 'later', label: 'Để em xem sau ạ', nextNodeId: null },
        ],
      },
      q2_accepted: {
        id: 'q2_accepted',
        lines: [
          'Tuyệt lắm! Em hãy ghé Điện Sùng Ân, tiến lên Minh Lâu và bấm phím [C] để lưu giữ khoảnh khắc đẹp nhất của Hiếu Lăng nhé.',
        ],
        choices: [{ id: 'ok', label: 'Em rõ rồi ạ!', nextNodeId: null }],
      },
      q2_active: {
        id: 'q2_active',
        lines: ['Gợi ý của cô dành cho em: {{HINT:q_ch02_02_thien_nhien}}'],
        choices: [{ id: 'ok', label: 'Dạ, em sẽ tiếp tục ngay!', nextNodeId: null }],
      },
      q2_ready: {
        id: 'q2_ready',
        lines: [
          'Bức ảnh và ghi chép về Điện Sùng Ân – Minh Lâu của em thật tinh tế! Em đã sẵn sàng hoàn thành nhiệm vụ này chưa?',
        ],
        choices: [
          {
            id: 'submit_ch02_q2',
            label: 'Hoàn thành nhiệm vụ Hòa điệu Thiên nhiên ✓',
            nextNodeId: 'q2_done',
            action: { type: 'complete_quest', questId: 'q_ch02_02_thien_nhien' },
          },
        ],
      },
      q2_done: {
        id: 'q2_done',
        lines: [
          'Chúc mừng em! Đừng quên trò chuyện với Anh Gia Bảo ở khu vực Minh Lâu để thử sức với trò chơi Kiến tạo Trục Thần Đạo nhé.',
        ],
        choices: [{ id: 'ok', label: 'Cảm ơn cô Ngọc Mai!', nextNodeId: null }],
      },
      q2_completed: {
        id: 'q2_completed',
        lines: [
          'Mỗi lần nhìn Minh Lâu soi bóng xuống Hồ Trừng Minh, ai cũng cảm nhận được sự bình yên sâu lắng của đất Huế.',
        ],
        choices: [{ id: 'ok', label: 'Thật đẹp cô ạ!', nextNodeId: null }],
      },
    },
  },
  {
    npcId: 'npc_ch02_giabao',
    entryRules: [
      { nodeId: 'q3_completed', condition: { questId: 'q_ch02_03_bo_cuc_hieu_lang', questStatusIn: ['completed'] } },
      { nodeId: 'q3_ready', condition: { questId: 'q_ch02_03_bo_cuc_hieu_lang', questStatusIn: ['ready_to_submit'] } },
      { nodeId: 'q3_active', condition: { questId: 'q_ch02_03_bo_cuc_hieu_lang', questStatusIn: ['active', 'evidence_collected'] } },
      { nodeId: 'q3_intro' },
    ],
    nodes: {
      q3_intro: {
        id: 'q3_intro',
        authenticityLevel: 'verified',
        lines: [
          'Chào bạn! Qua Cầu Thông Minh Chính Trực phía bắc là tới vòng tường gạch Bửu Thành — điểm kết thúc của trục Thần Đạo Hiếu Lăng.',
          'Bạn giúp mình khảo sát Bửu Thành rồi cùng hoàn thành thử thách sắp xếp 5 lớp công trình chuẩn xác trên Trục Thần Đạo nhé!',
        ],
        choices: [
          {
            id: 'accept_ch02_q3',
            label: 'Nhận nhiệm vụ: Kiến tạo Trục Thần Đạo Hiếu Lăng',
            nextNodeId: 'q3_accepted',
            action: { type: 'start_quest', questId: 'q_ch02_03_bo_cuc_hieu_lang' },
          },
          { id: 'later', label: 'Lát nữa mình quay lại nhé', nextNodeId: null },
        ],
      },
      q3_accepted: {
        id: 'q3_accepted',
        lines: [
          'Hay quá! Bạn hãy đi qua cầu lên Bửu Thành khảo sát trước, hoặc mở ngay thử thách Kiến tạo Trục Thần Đạo cùng mình bất cứ lúc nào!',
        ],
        choices: [
          {
            id: 'open_mg_axial_now',
            label: 'Mở ngay thử thách: Kiến tạo Trục Thần Đạo',
            nextNodeId: null,
            action: { type: 'open_minigame', questId: 'q_ch02_03_bo_cuc_hieu_lang', miniGameId: 'axial_symmetry' as never },
          },
          { id: 'explore_first', label: 'Để mình đi xem Bửu Thành trước', nextNodeId: null },
        ],
      },
      q3_active: {
        id: 'q3_active',
        lines: ['Gợi ý cho bạn: {{HINT:q_ch02_03_bo_cuc_hieu_lang}}'],
        choices: [
          {
            id: 'open_mg_axial',
            label: 'Thực hành thử thách: Kiến tạo Trục Thần Đạo Hiếu Lăng',
            nextNodeId: null,
            action: { type: 'open_minigame', questId: 'q_ch02_03_bo_cuc_hieu_lang', miniGameId: 'axial_symmetry' as never },
          },
          { id: 'close', label: 'Mình hiểu rồi', nextNodeId: null },
        ],
      },
      q3_ready: {
        id: 'q3_ready',
        lines: [
          'Quá đỉnh! Bạn vừa khảo sát tận nơi Bửu Thành vừa hoàn thành xuất sắc sơ đồ Trục Thần Đạo 5 lớp của Lăng Minh Mạng!',
        ],
        choices: [
          {
            id: 'submit_ch02_q3',
            label: 'Nộp sơ đồ hoàn chỉnh & Lưu Sổ tay ✓',
            nextNodeId: 'q3_done',
            action: { type: 'complete_quest', questId: 'q_ch02_03_bo_cuc_hieu_lang' },
          },
        ],
      },
      q3_done: {
        id: 'q3_done',
        lines: [
          'Chúc mừng bạn đã hoàn thành trọn vẹn hành trình nghiên cứu tại Hiếu Lăng! Bạn có thể quay về Bản đồ Thế giới [M] bất cứ lúc nào.',
        ],
        choices: [{ id: 'ok', label: 'Cảm ơn anh Gia Bảo!', nextNodeId: null }],
      },
      q3_completed: {
        id: 'q3_completed',
        lines: [
          'Sơ đồ Trục Thần Đạo Hiếu Lăng của chúng ta thật rõ ràng và chuẩn xác! Cảm ơn bạn đã đồng hành.',
        ],
        choices: [{ id: 'ok', label: 'Hẹn gặp lại anh!', nextNodeId: null }],
      },
    },
  },
];

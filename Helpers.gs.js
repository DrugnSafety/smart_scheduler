/**
 * Helpers.gs - 공통 유틸리티 함수
 * 날짜 처리, 포맷팅, 알림 등
 */

/**
 * 날짜/시간 포맷팅 (표시용)
 */
function formatDateTime(dateStr) {
  if (!dateStr) return '날짜 없음';
  
  try {
    const date = new Date(dateStr);
    const options = {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    };
    return date.toLocaleString('ko-KR', options);
  } catch (error) {
    return dateStr;
  }
}

/**
 * 날짜 포맷팅 (날짜만)
 */
function formatDate(dateStr) {
  if (!dateStr) return '';
  
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  } catch (error) {
    return dateStr;
  }
}

/**
 * 날짜/시간 포맷팅 (입력용)
 */
function formatDateTimeForInput(dateStr) {
  if (!dateStr) return '';
  
  try {
    const date = new Date(dateStr);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hour = String(date.getHours()).padStart(2, '0');
    const minute = String(date.getMinutes()).padStart(2, '0');
    
    return `${year}-${month}-${day} ${hour}:${minute}`;
  } catch (error) {
    return dateStr;
  }
}

/**
 * 날짜 포맷팅 (입력용)
 */
function formatDateForInput(dateStr) {
  if (!dateStr) return '';
  
  try {
    const date = new Date(dateStr);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    
    return `${year}-${month}-${day}`;
  } catch (error) {
    return dateStr;
  }
}

/**
 * 날짜/시간 파싱
 */
function parseDateTime(dateStr) {
  if (!dateStr) return null;
  
  try {
    // YYYY-MM-DD HH:MM 형식 파싱
    const match = dateStr.match(/(\d{4})-(\d{2})-(\d{2})\s*(\d{2})?:?(\d{2})?/);
    if (match) {
      return new Date(
        parseInt(match[1]),
        parseInt(match[2]) - 1,
        parseInt(match[3]),
        parseInt(match[4] || 0),
        parseInt(match[5] || 0)
      ).toISOString();
    }
    
    // 일반 Date 파싱 시도
    const date = new Date(dateStr);
    if (!isNaN(date.getTime())) {
      return date.toISOString();
    }
    
    return null;
  } catch (error) {
    return null;
  }
}

/**
 * 에러 표시
 */
function showError(message) {
  const card = CardService.newCardBuilder()
    .setHeader(CardService.newCardHeader()
      .setTitle('❌ 오류 발생')
      .setSubtitle('처리 중 문제가 발생했습니다'));
  
  const section = CardService.newCardSection()
    .addWidget(CardService.newTextParagraph()
      .setText(message));
  
  section.addWidget(CardService.newButtonSet()
    .addButton(CardService.newTextButton()
      .setText('🔄 다시 시도')
      .setOnClickAction(CardService.newAction()
        .setFunctionName('buildHomePage')))
    .addButton(CardService.newTextButton()
      .setText('🏠 메인화면')
      .setOnClickAction(CardService.newAction()
        .setFunctionName('buildHomePage'))));
  
  card.addSection(section);
  
  return card.build();
}

/**
 * 성공 알림
 */
function showSuccess(message) {
  return CardService.newActionResponseBuilder()
    .setNotification(CardService.newNotification()
      .setText('✅ ' + message))
    .build();
}

/**
 * 로딩 카드
 */
function showLoading(message) {
  const card = CardService.newCardBuilder()
    .addSection(CardService.newCardSection()
      .addWidget(CardService.newTextParagraph()
        .setText('⏳ ' + (message || '처리 중입니다...'))));
  
  return card.build();
}

/**
 * 테스트 함수 - 개발용
 */
function testAnalysis() {
  const testContent = {
    subject: '내일 오후 3시 회의',
    from: 'test@example.com',
    senderName: 'Test User',
    senderEmail: 'test@example.com',
    date: new Date(),
    body: '안녕하세요,\n\n내일 오후 3시에 회의실 A에서 프로젝트 검토 회의가 있습니다.\n참석자: 김과장, 이대리, 박사원\n\n회의 자료는 미리 준비해주세요.\n\n감사합니다.',
    htmlBody: '',
    attachments: [],
    inlineImages: []
  };
  
  const result = analyzeWithAI(testContent);
  console.log('Analysis result:', JSON.stringify(result, null, 2));
  
  return result;
}

/**
 * 디버그 함수
 */
function debugInfo() {
  console.log('=== Smart Schedule Debug Info ===');
  console.log('Version:', VERSION);
  
  // 설정 확인
  try {
    const config = getConfiguration();
    console.log('Config:', JSON.stringify(config, null, 2));
  } catch (e) {
    console.log('Config Error:', e.toString());
  }
  
  // 함수 확인
  const requiredFunctions = [
    'buildHomePage',
    'analyzeCurrentEmail',
    'analyzeWithAI',
    'createCalendarEvent',
    'createTask',
    'getUserCalendars',
    'matchCalendarCategory',
    'registerAllItems'
  ];
  
  requiredFunctions.forEach(func => {
    if (typeof this[func] === 'function') {
      console.log(`✅ ${func}`);
    } else {
      console.log(`❌ ${func} - Missing`);
    }
  });
  
  console.log('=== Debug Complete ===');
  return 'Check logs for debug info';
}
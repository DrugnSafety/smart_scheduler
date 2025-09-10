/**
 * Code.gs - 메인 진입점 및 홈페이지 UI
 * Smart Schedule & Task Auto-Register v2.3
 */

const ADDON_NAME = 'Smart Schedule & Task';
const VERSION = '2.3.0';

/**
 * Gmail Add-on 홈페이지 빌드
 */
function buildHomePage() {
  // 초기 설정 확인
  if (!checkInitialSetup()) {
    return showInitialSetup();
  }
  
  const config = getConfiguration();
  
  const card = CardService.newCardBuilder()
    .setHeader(CardService.newCardHeader()
      .setTitle(ADDON_NAME)
      .setSubtitle(`v${VERSION}`)
      .setImageUrl('https://www.gstatic.com/images/icons/material/system/2x/schedule_black_48dp.png'))
    .addSection(buildMainSection())
    .addSection(buildConfigSection(config))
    .addSection(buildQuickLinksSection())
    .setFixedFooter(buildFooter());
    
  return card.build();
}

/**
 * 메인 섹션 구성
 */
function buildMainSection() {
  const section = CardService.newCardSection()
    .setHeader('📧 이메일 분석');
  
  const messageId = getCurrentMessageId();
  
  if (messageId) {
    section.addWidget(CardService.newTextParagraph()
      .setText('현재 열린 이메일을 분석하여 일정과 작업을 자동으로 추출합니다.'));
    
    section.addWidget(CardService.newTextButton()
      .setText('🔍 일정/작업 추출')
      .setTextButtonStyle(CardService.TextButtonStyle.FILLED)
      .setOnClickAction(CardService.newAction()
        .setFunctionName('analyzeCurrentEmail')));
  } else {
    section.addWidget(CardService.newTextParagraph()
      .setText('Gmail에서 이메일을 열고 이 기능을 사용하세요.'));
  }
  
  return section;
}

/**
 * 설정 섹션 구성
 */
function buildConfigSection(config) {
  const section = CardService.newCardSection()
    .setHeader('⚙️ 현재 설정');
  
  const modelInfo = getModelDisplayName(config.provider, config.model);
  
  section.addWidget(CardService.newKeyValue()
    .setTopLabel('AI 모델')
    .setContent(modelInfo)
    .setIcon(CardService.Icon.DESCRIPTION));
  
  // 기본 캘린더 이름 가져오기
  const calendars = getUserCalendars();
  const defaultCalendar = calendars.find(cal => cal.id === config.defaultCalendar);
  const calendarName = defaultCalendar ? defaultCalendar.name : 'Primary';
  
  section.addWidget(CardService.newKeyValue()
    .setTopLabel('기본 캘린더')
    .setContent(calendarName)
    .setIcon(CardService.Icon.EVENT));
  
  // 자동 매칭 상태 표시
  if (config.autoMatchCalendar === 'true') {
    section.addWidget(CardService.newKeyValue()
      .setTopLabel('자동 캘린더 매칭')
      .setContent('활성화 ✅')
      .setIcon(CardService.Icon.BOOKMARK));
  }
  
  section.addWidget(CardService.newTextButton()
    .setText('⚙️ 설정 변경')
    .setOnClickAction(CardService.newAction()
      .setFunctionName('showSettings')));
      
  return section;
}

/**
 * 빠른 링크 섹션
 */
function buildQuickLinksSection() {
  const section = CardService.newCardSection()
    .setHeader('🔗 빠른 링크');
  
  section.addWidget(CardService.newButtonSet()
    .addButton(CardService.newTextButton()
      .setText('📊 통계')
      .setOnClickAction(CardService.newAction()
        .setFunctionName('showUsageStats')))
    .addButton(CardService.newTextButton()
      .setText('❓ 도움말')
      .setOnClickAction(CardService.newAction()
        .setFunctionName('showHelp'))));
  
  return section;
}

/**
 * 푸터 구성
 */
function buildFooter() {
  return CardService.newFixedFooter()
    .setPrimaryButton(CardService.newTextButton()
      .setText('🔄 새로고침')
      .setOnClickAction(CardService.newAction()
        .setFunctionName('buildHomePage')));
}

/**
 * 현재 이메일 분석
 */
function analyzeCurrentEmail(e) {
  try {
    // 초기 설정 확인
    if (!checkInitialSetup()) {
      return showInitialSetup();
    }
    
    let messageId;
    if (e && e.parameters && e.parameters.messageId) {
      messageId = e.parameters.messageId;
    } else {
      messageId = getCurrentMessageId();
    }
    
    if (!messageId) {
      return showError('열린 이메일을 찾을 수 없습니다.\nGmail에서 이메일을 열고 다시 시도해주세요.');
    }
    
    const message = GmailApp.getMessageById(messageId);
    const emailContent = extractEmailContent(message);
    
    // AI 분석 실행
    const analysisResult = analyzeWithAI(emailContent);
    
    // 캘린더 매칭
    const categoryMatch = matchCalendarCategory(analysisResult, emailContent);
    
    // 사용 통계 업데이트
    updateUsageStats('analysis');
    
    // 결과 카드 생성
    return buildAnalysisResultCard(analysisResult, emailContent, categoryMatch);
    
  } catch (error) {
    console.error('Email analysis error:', error);
    
    // API 키 오류 체크
    if (error.toString().includes('API 키')) {
      return CardService.newCardBuilder()
        .setHeader(CardService.newCardHeader()
          .setTitle('⚠️ API 키 오류')
          .setSubtitle('설정이 필요합니다'))
        .addSection(CardService.newCardSection()
          .addWidget(CardService.newTextParagraph()
            .setText(error.toString()))
          .addWidget(CardService.newTextButton()
            .setText('⚙️ 설정하기')
            .setOnClickAction(CardService.newAction()
              .setFunctionName('showSettings'))))
        .build();
    }
    
    return showError('이메일 분석 중 오류가 발생했습니다: ' + error.toString());
  }
}

/**
 * 현재 메시지 ID 가져오기
 */
function getCurrentMessageId() {
  const userProperties = PropertiesService.getUserProperties();
  const savedMessageId = userProperties.getProperty('CURRENT_MESSAGE_ID');
  
  if (savedMessageId) {
    return savedMessageId;
  }
  
  // 테스트용: 최근 메시지 가져오기
  try {
    const threads = GmailApp.getInboxThreads(0, 1);
    if (threads.length > 0) {
      const messages = threads[0].getMessages();
      if (messages.length > 0) {
        return messages[messages.length - 1].getId();
      }
    }
  } catch (error) {
    console.error('Error getting message ID:', error);
  }
  
  return null;
}

/**
 * 이메일 컨텐츠 추출
 */
function extractEmailContent(message) {
  const from = message.getFrom();
  const [senderName, senderEmail] = parseSenderInfo(from);
  
  const content = {
    subject: message.getSubject(),
    from: from,
    senderName: senderName,
    senderEmail: senderEmail,
    date: message.getDate(),
    body: message.getPlainBody(),
    htmlBody: message.getBody(),
    attachments: [],
    inlineImages: []
  };
  
  // 첨부파일 및 인라인 이미지 처리
  try {
    const attachments = message.getAttachments();
    attachments.forEach(attachment => {
      const contentType = attachment.getContentType();
      
      if (contentType.startsWith('image/')) {
        const imageData = {
          name: attachment.getName(),
          contentType: contentType,
          size: attachment.getSize(),
          data: Utilities.base64Encode(attachment.getBytes())
        };
        
        if (attachment.isInlineImage()) {
          content.inlineImages.push(imageData);
        } else {
          content.attachments.push(imageData);
        }
      }
    });
  } catch (e) {
    console.log('Attachment processing error:', e);
  }
  
  return content;
}

/**
 * 보낸사람 정보 파싱
 */
function parseSenderInfo(from) {
  const match = from.match(/^(.+?)\s*<(.+?)>$/);
  if (match) {
    return [match[1].trim(), match[2].trim()];
  }
  
  if (from.includes('@')) {
    return ['', from.trim()];
  }
  
  return [from, ''];
}

/**
 * 모델 표시 이름 가져오기
 */
function getModelDisplayName(provider, model) {
  const displayNames = {
    // OpenAI
    'openai': {
      'gpt-5': 'GPT-5 (최신)',
      'gpt-5-mini': 'GPT-5 Mini',
      'gpt-5-nano': 'GPT-5 Nano',
      'gpt-4o': 'GPT-4o',
      'gpt-4o-mini': 'GPT-4o Mini',
      'gpt-4-turbo-2024-04-09': 'GPT-4 Turbo',
      'o1': 'o1 (추론)',
      'o1-preview': 'o1 Preview',
      'o1-mini': 'o1 Mini'
    },
    // Google
    'google': {
      'gemini-2.5-flash': 'Gemini 2.5 Flash (최신)',
      'gemini-2.5-pro': 'Gemini 2.5 Pro',
      'gemini-2.0-flash-thinking-exp': 'Gemini 2.0 Thinking',
      'gemini-2.0-flash-exp': 'Gemini 2.0 Flash',
      'gemini-1.5-pro-002': 'Gemini 1.5 Pro',
      'gemini-1.5-flash-002': 'Gemini 1.5 Flash',
      'gemini-1.5-flash-8b': 'Gemini 1.5 Flash 8B'
    },
    // Anthropic
    'anthropic': {
      'claude-4.1-opus': 'Claude 4.1 Opus (최신)',
      'claude-4-sonnet': 'Claude 4 Sonnet',
      'claude-3-5-sonnet-20241022': 'Claude 3.5 Sonnet',
      'claude-3-5-haiku-20241022': 'Claude 3.5 Haiku',
      'claude-3-opus-20240229': 'Claude 3 Opus',
      'claude-3-sonnet-20240229': 'Claude 3 Sonnet',
      'claude-3-haiku-20240307': 'Claude 3 Haiku'
    }
  };
  
  if (displayNames[provider] && displayNames[provider][model]) {
    return `${provider.toUpperCase()} - ${displayNames[provider][model]}`;
  }
  
  return `${provider} - ${model}`;
}

/**
 * Gmail 컨텍스트 트리거
 */
function onGmailMessage(e) {
  if (!e || !e.gmail || !e.gmail.messageId) {
    return buildHomePage();
  }
  
  const messageId = e.gmail.messageId;
  
  PropertiesService.getUserProperties()
    .setProperty('CURRENT_MESSAGE_ID', messageId);
  
  return buildGmailContextCard(messageId);
}

/**
 * Gmail 컨텍스트 카드 생성
 */
function buildGmailContextCard(messageId) {
  try {
    // 초기 설정 확인
    if (!checkInitialSetup()) {
      return showInitialSetup();
    }
    
    const message = GmailApp.getMessageById(messageId);
    
    const card = CardService.newCardBuilder()
      .setHeader(CardService.newCardHeader()
        .setTitle('📧 Smart Schedule')
        .setSubtitle(message.getSubject()));
    
    const section = CardService.newCardSection();
    
    section.addWidget(CardService.newKeyValue()
      .setTopLabel('보낸 사람')
      .setContent(message.getFrom())
      .setIcon(CardService.Icon.PERSON));
    
    section.addWidget(CardService.newKeyValue()
      .setTopLabel('받은 날짜')
      .setContent(formatDateTime(message.getDate().toISOString()))
      .setIcon(CardService.Icon.CLOCK));
    
    // 첨부파일 확인
    const attachments = message.getAttachments();
    const imageCount = attachments.filter(att => 
      att.getContentType().startsWith('image/')).length;
    
    if (imageCount > 0) {
      section.addWidget(CardService.newKeyValue()
        .setTopLabel('첨부 이미지')
        .setContent(`${imageCount}개`)
        .setIcon(CardService.Icon.OFFER));
    }
    
    section.addWidget(CardService.newDivider());
    
    section.addWidget(CardService.newTextButton()
      .setText('🔍 일정/작업 추출')
      .setTextButtonStyle(CardService.TextButtonStyle.FILLED)
      .setOnClickAction(CardService.newAction()
        .setFunctionName('analyzeCurrentEmail')
        .setParameters({ messageId: messageId })));
    
    card.addSection(section);
    return card.build();
    
  } catch (error) {
    console.error('Error in buildGmailContextCard:', error);
    return buildHomePage();
  }
}

/**
 * 홈페이지 트리거
 */
function onHomepage(e) {
  return buildHomePage();
}

/**
 * 초기화 함수 (처음 설치 시)
 */
function initializeAddon() {
  // 초기 설정 체크
  if (!checkInitialSetup()) {
    return showInitialSetup();
  }
  
  return buildHomePage();
}
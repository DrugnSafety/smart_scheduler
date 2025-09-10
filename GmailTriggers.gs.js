/**
 * GmailTriggers.gs - Gmail 컨텍스트 트리거
 * Gmail 메시지 열 때 자동으로 실행되는 트리거
 */

/**
 * Gmail 메시지 컨텍스트 트리거
 */
function onGmailMessage(e) {
  // Gmail 컨텍스트 확인
  if (!e || !e.gmail || !e.gmail.messageId) {
    return buildHomePage();
  }
  
  const messageId = e.gmail.messageId;
  const accessToken = e.gmail.accessToken;
  
  // 메시지 ID 저장
  PropertiesService.getUserProperties()
    .setProperty('CURRENT_MESSAGE_ID', messageId);
  
  try {
    const message = GmailApp.getMessageById(messageId);
    
    const card = CardService.newCardBuilder()
      .setHeader(CardService.newCardHeader()
        .setTitle('📧 Smart Schedule')
        .setSubtitle(message.getSubject()));
    
    const section = CardService.newCardSection();
    
    // 메시지 정보 표시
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
    
    // 분석 버튼
    section.addWidget(CardService.newTextButton()
      .setText('🔍 일정/작업 추출')
      .setTextButtonStyle(CardService.TextButtonStyle.FILLED)
      .setOnClickAction(CardService.newAction()
        .setFunctionName('analyzeCurrentEmail')
        .setParameters({ 
          messageId: messageId
        })));
    
    card.addSection(section);
    return card.build();
    
  } catch (error) {
    console.error('Error in onGmailMessage:', error);
    return buildHomePage();
  }
}

/**
 * Gmail Compose 트리거 (선택사항)
 */
function onGmailCompose(e) {
  const card = CardService.newCardBuilder()
    .setHeader(CardService.newCardHeader()
      .setTitle('📝 일정 추가')
      .setSubtitle('이메일에 일정 정보 추가'));
  
  const section = CardService.newCardSection();
  
  section.addWidget(CardService.newTextParagraph()
    .setText('이메일 작성 중 일정을 추가하려면 메인 화면에서 일정을 생성하세요.'));
  
  section.addWidget(CardService.newTextButton()
    .setText('📅 일정 생성하기')
    .setOnClickAction(CardService.newAction()
      .setFunctionName('buildHomePage')));
  
  card.addSection(section);
  
  return card.build();
}
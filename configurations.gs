/**
 * 설정 페이지 표시
 */
function showSettings() {
  const config = getConfiguration();
  
  const card = CardService.newCardBuilder()
    .setHeader(CardService.newCardHeader()
      .setTitle('⚙️ Smart Schedule 설정')
      .setSubtitle('AI 모델 및 연동 설정'));
  
  // AI 모델 설정 섹션
  const section = CardService.newCardSection()
    .setHeader('🤖 AI 모델 설정');
  
  // AI 제공자 선택
  section.addWidget(CardService.newSelectionInput/**
 * Configuration.gs - 설정 관리 모듈
 * API 키 관리, 사용자 설정, 암호화
 */

/**
 * 설정 가져오기
 */
function getConfiguration() {
  const userProperties = PropertiesService.getUserProperties();
  const configStr = userProperties.getProperty('CONFIG');
  
  if (configStr) {
    try {
      return JSON.parse(configStr);
    } catch (e) {
      console.error('Config parse error:', e);
    }
  }
  
  // 기본 설정 반환
  return {
    provider: 'openai',
    model: 'gpt-4o',
    defaultCalendar: 'primary',
    autoMatchCalendar: 'true',
    enableImageAnalysis: 'false',
    calendarMatchingRules: getDefaultMatchingRules(),
    extractionFields: getDefaultExtractionFields()
  };
}

/**
 * 암호화 키 가져오기
 */
function getEncryptionKey() {
  return PropertiesService.getScriptProperties().getProperty('ENCRYPTION_KEY') || 'default-encryption-key-2024';
}

/**
 * 초기 설정 확인
 */
function checkInitialSetup() {
  const config = getConfiguration();
  const userProperties = PropertiesService.getUserProperties();
  
  // API 키 확인
  const hasApiKey = userProperties.getProperty(`API_KEY_${config.provider.toUpperCase()}`);
  
  if (!hasApiKey || !config.provider) {
    return false;
  }
  
  return true;
}

/**
 * 초기 설정 카드
 */
function showInitialSetup() {
  const card = CardService.newCardBuilder()
    .setHeader(CardService.newCardHeader()
      .setTitle('🚀 Smart Schedule 초기 설정')
      .setSubtitle('처음 사용하시는군요! 간단한 설정을 완료해주세요.'));
  
  const section = CardService.newCardSection();
  
  section.addWidget(CardService.newTextParagraph()
    .setText('Smart Schedule를 사용하기 위해 AI 서비스의 API 키가 필요합니다.\n\n아래에서 사용할 AI 서비스를 선택하고 API 키를 입력해주세요.'));
  
  // AI 제공자 선택
  const providerDropdown = CardService.newSelectionInput()
    .setType(CardService.SelectionInputType.DROPDOWN)
    .setTitle('AI 제공자')
    .setFieldName('provider')
    .addItem('OpenAI', 'openai', true)
    .addItem('Google Gemini', 'google', false)
    .addItem('Anthropic Claude', 'anthropic', false)
    .setOnChangeAction(CardService.newAction()
      .setFunctionName('updateInitialModelDropdown'));
  
  section.addWidget(providerDropdown);
  
  // 모델 선택 - 초기값은 OpenAI
  const modelDropdown = CardService.newSelectionInput()
    .setType(CardService.SelectionInputType.DROPDOWN)
    .setTitle('모델 선택')
    .setFieldName('model');
  
  const openaiModels = getModelsForProvider('openai');
  openaiModels.forEach((model, index) => {
    modelDropdown.addItem(model.name, model.value, index === 0);
  });
  
  section.addWidget(modelDropdown);
  
  // API 키 입력
  section.addWidget(CardService.newTextInput()
    .setFieldName('apiKey')
    .setTitle('API Key')
    .setHint('선택한 AI 서비스의 API 키를 입력하세요'));
  
  // 기본 캘린더 선택
  const calendars = getUserCalendars();
  const calendarDropdown = CardService.newSelectionInput()
    .setType(CardService.SelectionInputType.DROPDOWN)
    .setTitle('기본 캘린더')
    .setFieldName('defaultCalendar');
  
  calendars.forEach(calendar => {
    calendarDropdown.addItem(
      calendar.name,
      calendar.id,
      calendar.isPrimary
    );
  });
  
  section.addWidget(calendarDropdown);
  
  section.addWidget(CardService.newDivider());
  
  section.addWidget(CardService.newTextParagraph()
    .setText('💡 <b>API 키 받는 방법</b>\n\n' +
      '• OpenAI: https://platform.openai.com/api-keys\n' +
      '• Google: https://makersuite.google.com/app/apikey\n' +
      '• Anthropic: https://console.anthropic.com/'));
  
  card.addSection(section);
  
  card.setFixedFooter(CardService.newFixedFooter()
    .setPrimaryButton(CardService.newTextButton()
      .setText('✅ 설정 완료')
      .setOnClickAction(CardService.newAction()
        .setFunctionName('saveInitialSetup'))));
  
  return card.build();
}

/**
 * 초기 설정에서 Provider 변경 시 모델 드롭다운 업데이트
 */
function updateInitialModelDropdown(e) {
  const provider = e.formInput.provider;
  
  const card = CardService.newCardBuilder()
    .setHeader(CardService.newCardHeader()
      .setTitle('🚀 Smart Schedule 초기 설정')
      .setSubtitle('처음 사용하시는군요! 간단한 설정을 완료해주세요.'));
  
  const section = CardService.newCardSection();
  
  section.addWidget(CardService.newTextParagraph()
    .setText('Smart Schedule를 사용하기 위해 AI 서비스의 API 키가 필요합니다.\n\n아래에서 사용할 AI 서비스를 선택하고 API 키를 입력해주세요.'));
  
  // AI 제공자 선택 (현재 선택 유지)
  const providerDropdown = CardService.newSelectionInput()
    .setType(CardService.SelectionInputType.DROPDOWN)
    .setTitle('AI 제공자')
    .setFieldName('provider')
    .addItem('OpenAI', 'openai', provider === 'openai')
    .addItem('Google Gemini', 'google', provider === 'google')
    .addItem('Anthropic Claude', 'anthropic', provider === 'anthropic')
    .setOnChangeAction(CardService.newAction()
      .setFunctionName('updateInitialModelDropdown'));
  
  section.addWidget(providerDropdown);
  
  // 모델 선택 - Provider에 따라 변경
  const modelDropdown = CardService.newSelectionInput()
    .setType(CardService.SelectionInputType.DROPDOWN)
    .setTitle('모델 선택')
    .setFieldName('model');
  
  const models = getModelsForProvider(provider);
  models.forEach((model, index) => {
    modelDropdown.addItem(model.name, model.value, index === 0);
  });
  
  section.addWidget(modelDropdown);
  
  // API 키 입력 (값 유지)
  section.addWidget(CardService.newTextInput()
    .setFieldName('apiKey')
    .setTitle('API Key')
    .setValue(e.formInput.apiKey || '')
    .setHint('선택한 AI 서비스의 API 키를 입력하세요'));
  
  // 기본 캘린더 선택 (값 유지)
  const calendars = getUserCalendars();
  const calendarDropdown = CardService.newSelectionInput()
    .setType(CardService.SelectionInputType.DROPDOWN)
    .setTitle('기본 캘린더')
    .setFieldName('defaultCalendar');
  
  calendars.forEach(calendar => {
    calendarDropdown.addItem(
      calendar.name,
      calendar.id,
      calendar.id === (e.formInput.defaultCalendar || (calendar.isPrimary ? calendar.id : null))
    );
  });
  
  section.addWidget(calendarDropdown);
  
  section.addWidget(CardService.newDivider());
  
  section.addWidget(CardService.newTextParagraph()
    .setText('💡 <b>API 키 받는 방법</b>\n\n' +
      '• OpenAI: https://platform.openai.com/api-keys\n' +
      '• Google: https://makersuite.google.com/app/apikey\n' +
      '• Anthropic: https://console.anthropic.com/'));
  
  card.addSection(section);
  
  card.setFixedFooter(CardService.newFixedFooter()
    .setPrimaryButton(CardService.newTextButton()
      .setText('✅ 설정 완료')
      .setOnClickAction(CardService.newAction()
        .setFunctionName('saveInitialSetup'))));
  
  return card.build();
}

/**
 * 초기 설정 저장
 */
function saveInitialSetup(e) {
  try {
    const formInputs = e.formInput;
    
    if (!formInputs.apiKey || formInputs.apiKey.trim() === '') {
      return CardService.newActionResponseBuilder()
        .setNotification(CardService.newNotification()
          .setText('❌ API 키를 입력해주세요'))
        .build();
    }
    
    const userProperties = PropertiesService.getUserProperties();
    
    // API 키 암호화 저장
    const encryptedKey = encryptApiKey(formInputs.apiKey, formInputs.provider);
    userProperties.setProperty(`API_KEY_${formInputs.provider.toUpperCase()}`, encryptedKey);
    
    // 설정 저장
    const config = {
      provider: formInputs.provider,
      model: formInputs.model || getDefaultModelForProvider(formInputs.provider),
      defaultCalendar: formInputs.defaultCalendar || 'primary',
      autoMatchCalendar: 'true',
      enableImageAnalysis: 'false',
      calendarMatchingRules: getDefaultMatchingRules(),
      extractionFields: getDefaultExtractionFields(),
      lastUpdated: new Date().toISOString(),
      setupCompleted: true
    };
    
    userProperties.setProperty('CONFIG', JSON.stringify(config));
    
    return CardService.newActionResponseBuilder()
      .setNotification(CardService.newNotification()
        .setText('✅ 초기 설정이 완료되었습니다!'))
      .setNavigation(CardService.newNavigation()
        .popToRoot()
        .updateCard(buildHomePage()))
      .build();
      
  } catch (error) {
    console.error('Initial setup error:', error);
    return showError('설정 저장 중 오류가 발생했습니다: ' + error.toString());
  }
}

/**
 * 설정 페이지 표시
 */
function showSettings() {
  const config = getConfiguration();
  const calendars = getUserCalendars();
  
  const card = CardService.newCardBuilder()
    .setHeader(CardService.newCardHeader()
      .setTitle('⚙️ Smart Schedule 설정')
      .setSubtitle('AI 모델 및 연동 설정'));
  
  // AI 모델 설정 섹션
  card.addSection(buildAIModelSection(config));
  
  // 캘린더 설정 섹션
  card.addSection(buildCalendarSection(config, calendars));
  
  // 고급 설정 섹션
  card.addSection(buildAdvancedSection(config));
  
  // 저장 버튼
  card.setFixedFooter(CardService.newFixedFooter()
    .setPrimaryButton(CardService.newTextButton()
      .setText('💾 설정 저장')
      .setOnClickAction(CardService.newAction()
        .setFunctionName('saveSettings'))));
  
  return card.build();
}

/**
 * AI 모델 설정 섹션
 */
function buildAIModelSection(config) {
  const section = CardService.newCardSection()
    .setHeader('🤖 AI 모델 설정');
  
  // AI 제공자 선택
  const providerDropdown = CardService.newSelectionInput()
    .setType(CardService.SelectionInputType.DROPDOWN)
    .setTitle('AI 제공자')
    .setFieldName('provider')
    .addItem('OpenAI', 'openai', config.provider === 'openai')
    .addItem('Google Gemini', 'google', config.provider === 'google')
    .addItem('Anthropic Claude', 'anthropic', config.provider === 'anthropic')
    .setOnChangeAction(CardService.newAction()
      .setFunctionName('updateSettingsModelDropdown'));
  
  section.addWidget(providerDropdown);
  
  // 모델 선택
  const modelDropdown = CardService.newSelectionInput()
    .setType(CardService.SelectionInputType.DROPDOWN)
    .setTitle('모델 선택')
    .setFieldName('model');
  
  const models = getModelsForProvider(config.provider);
  models.forEach(model => {
    modelDropdown.addItem(
      model.name,
      model.value,
      model.value === config.model
    );
  });
  
  section.addWidget(modelDropdown);
  
  // API Key 입력
  const apiKeyInput = CardService.newTextInput()
    .setFieldName('apiKey')
    .setTitle('API Key')
    .setValue(config.apiKey ? '••••••••' : '')
    .setHint('API 키를 입력하세요');
  
  section.addWidget(apiKeyInput);
  
  // 모델 정보 표시
  section.addWidget(CardService.newTextParagraph()
    .setText(getModelInfo(config.provider, config.model)));
  
  return section;
}

/**
 * 설정 페이지에서 Provider 변경 시 모델 드롭다운 업데이트
 */
function updateSettingsModelDropdown(e) {
  const provider = e.formInput.provider;
  const config = getConfiguration();
  const calendars = getUserCalendars();
  
  // 설정 업데이트
  config.provider = provider;
  config.model = getDefaultModelForProvider(provider);
  
  const card = CardService.newCardBuilder()
    .setHeader(CardService.newCardHeader()
      .setTitle('⚙️ Smart Schedule 설정')
      .setSubtitle('AI 모델 및 연동 설정'));
  
  // AI 모델 설정 섹션 (업데이트된 provider로)
  const section = CardService.newCardSection()
    .setHeader('🤖 AI 모델 설정');
  
  // AI 제공자 선택
  const providerDropdown = CardService.newSelectionInput()
    .setType(CardService.SelectionInputType.DROPDOWN)
    .setTitle('AI 제공자')
    .setFieldName('provider')
    .addItem('OpenAI', 'openai', provider === 'openai')
    .addItem('Google Gemini', 'google', provider === 'google')
    .addItem('Anthropic Claude', 'anthropic', provider === 'anthropic')
    .setOnChangeAction(CardService.newAction()
      .setFunctionName('updateSettingsModelDropdown'));
  
  section.addWidget(providerDropdown);
  
  // 모델 선택 (새 provider에 맞게)
  const modelDropdown = CardService.newSelectionInput()
    .setType(CardService.SelectionInputType.DROPDOWN)
    .setTitle('모델 선택')
    .setFieldName('model');
  
  const models = getModelsForProvider(provider);
  models.forEach((model, index) => {
    modelDropdown.addItem(
      model.name,
      model.value,
      index === 0
    );
  });
  
  section.addWidget(modelDropdown);
  
  // API Key 입력
  section.addWidget(CardService.newTextInput()
    .setFieldName('apiKey')
    .setTitle('API Key')
    .setValue(e.formInput.apiKey || '')
    .setHint('API 키를 입력하세요'));
  
  // 모델 정보 표시
  section.addWidget(CardService.newTextParagraph()
    .setText(getModelInfo(provider, models[0].value)));
  
  card.addSection(section);
  
  // 캘린더 설정 섹션 (기존 값 유지)
  card.addSection(buildCalendarSection(config, calendars));
  
  // 고급 설정 섹션
  card.addSection(buildAdvancedSection(config));
  
  // 저장 버튼
  card.setFixedFooter(CardService.newFixedFooter()
    .setPrimaryButton(CardService.newTextButton()
      .setText('💾 설정 저장')
      .setOnClickAction(CardService.newAction()
        .setFunctionName('saveSettings'))));
  
  return card.build();
}

/**
 * Provider별 모델 목록 (최신 모델 업데이트)
 */
function getModelsForProvider(provider) {
  const models = {
    openai: [
      {name: 'GPT-4o (최신)', value: 'gpt-4o'},
      {name: 'GPT-4o Mini', value: 'gpt-4o-mini'},
      {name: 'GPT-4 Turbo', value: 'gpt-4-turbo-2024-04-09'},
      {name: 'o1 (추론 특화)', value: 'o1'},
      {name: 'o1-preview', value: 'o1-preview'},
      {name: 'o1-mini', value: 'o1-mini'}
    ],
    google: [
      {name: 'Gemini 2.0 Flash Thinking', value: 'gemini-2.0-flash-thinking-exp'},
      {name: 'Gemini 2.0 Flash', value: 'gemini-2.0-flash-exp'},
      {name: 'Gemini 1.5 Pro', value: 'gemini-1.5-pro-002'},
      {name: 'Gemini 1.5 Flash', value: 'gemini-1.5-flash-002'},
      {name: 'Gemini 1.5 Flash 8B', value: 'gemini-1.5-flash-8b'}
    ],
    anthropic: [
      {name: 'Claude 3.5 Sonnet (최신)', value: 'claude-3-5-sonnet-20241022'},
      {name: 'Claude 3.5 Haiku', value: 'claude-3-5-haiku-20241022'},
      {name: 'Claude 3 Opus', value: 'claude-3-opus-20240229'},
      {name: 'Claude 3 Sonnet', value: 'claude-3-sonnet-20240229'},
      {name: 'Claude 3 Haiku', value: 'claude-3-haiku-20240307'}
    ]
  };
  
  return models[provider] || models.openai;
}

/**
 * 기본 모델 가져오기
 */
function getDefaultModelForProvider(provider) {
  const defaults = {
    openai: 'gpt-4o',
    google: 'gemini-2.0-flash-exp',
    anthropic: 'claude-3-5-sonnet-20241022'
  };
  
  return defaults[provider] || 'gpt-4o';
}

/**
 * 캘린더 설정 섹션
 */
function buildCalendarSection(config, calendars) {
  const section = CardService.newCardSection()
    .setHeader('📅 캘린더 설정');
  
  // 기본 캘린더 선택
  const calendarDropdown = CardService.newSelectionInput()
    .setType(CardService.SelectionInputType.DROPDOWN)
    .setTitle('기본 캘린더')
    .setFieldName('defaultCalendar');
  
  calendars.forEach(calendar => {
    calendarDropdown.addItem(
      calendar.name,
      calendar.id,
      calendar.id === config.defaultCalendar
    );
  });
  
  section.addWidget(calendarDropdown);
  
  // 자동 캘린더 매칭
  section.addWidget(CardService.newSelectionInput()
    .setType(CardService.SelectionInputType.CHECK_BOX)
    .setFieldName('autoMatchCalendar')
    .setTitle('자동 캘린더 매칭')
    .addItem('AI가 이메일 내용을 분석하여 적절한 캘린더를 자동 선택', 'true', config.autoMatchCalendar === 'true'));
  
  // 이미지 분석
  section.addWidget(CardService.newSelectionInput()
    .setType(CardService.SelectionInputType.CHECK_BOX)
    .setFieldName('enableImageAnalysis')
    .setTitle('이미지 분석')
    .addItem('이메일 내 이미지에서 일정 정보를 추출 (Vision 모델 필요)', 'true', config.enableImageAnalysis === 'true'));
  
  return section;
}

/**
 * 고급 설정 섹션
 */
function buildAdvancedSection(config) {
  const section = CardService.newCardSection()
    .setHeader('🔧 고급 설정')
    .setCollapsible(true)
    .setNumUncollapsibleWidgets(0);
  
  // 추출 필드 설정
  section.addWidget(CardService.newTextButton()
    .setText('📋 추출 필드 설정')
    .setOnClickAction(CardService.newAction()
      .setFunctionName('showExtractionFieldsSettings')));
  
  // 매칭 규칙 설정
  section.addWidget(CardService.newTextButton()
    .setText('🔄 매칭 규칙 설정')
    .setOnClickAction(CardService.newAction()
      .setFunctionName('showMatchingRulesSettings')));
  
  // 데이터 초기화
  section.addWidget(CardService.newDivider());
  section.addWidget(CardService.newTextButton()
    .setText('🗑️ 모든 설정 초기화')
    .setTextButtonStyle(CardService.TextButtonStyle.TEXT)
    .setOnClickAction(CardService.newAction()
      .setFunctionName('confirmResetSettings')));
  
  return section;
}

/**
 * 매칭 규칙 설정 페이지
 */
function showMatchingRulesSettings() {
  const config = getConfiguration();
  const rules = config.calendarMatchingRules || getDefaultMatchingRules();
  const calendars = getUserCalendars();
  
  const card = CardService.newCardBuilder()
    .setHeader(CardService.newCardHeader()
      .setTitle('🔄 캘린더 매칭 규칙')
      .setSubtitle('이메일을 자동으로 분류할 규칙 설정'));
  
  // 캘린더별 규칙 섹션
  calendars.forEach((calendar, index) => {
    if (index >= 5) return; // 최대 5개 캘린더만 표시
    
    const section = CardService.newCardSection()
      .setHeader(`📅 ${calendar.name}`);
    
    // 도메인 규칙
    const domainRule = rules.calendarRules && rules.calendarRules[calendar.id] 
      ? rules.calendarRules[calendar.id].domains.join(', ') 
      : '';
    
    section.addWidget(CardService.newTextInput()
      .setFieldName(`domains_${calendar.id}`)
      .setTitle('도메인')
      .setValue(domainRule)
      .setHint('예: company.com, partner.co.kr (쉼표로 구분)'));
    
    // 키워드 규칙
    const keywordRule = rules.calendarRules && rules.calendarRules[calendar.id]
      ? rules.calendarRules[calendar.id].keywords.join(', ')
      : '';
    
    section.addWidget(CardService.newTextInput()
      .setFieldName(`keywords_${calendar.id}`)
      .setTitle('키워드')
      .setValue(keywordRule)
      .setHint('예: 회의, 미팅, meeting (쉼표로 구분)'));
    
    // 설명
    section.addWidget(CardService.newTextParagraph()
      .setText(`이 캘린더로 자동 분류될 이메일의 도메인과 키워드를 설정하세요.`));
    
    card.addSection(section);
  });
  
  // 저장 버튼
  card.setFixedFooter(CardService.newFixedFooter()
    .setPrimaryButton(CardService.newTextButton()
      .setText('💾 규칙 저장')
      .setOnClickAction(CardService.newAction()
        .setFunctionName('saveMatchingRules')))
    .setSecondaryButton(CardService.newTextButton()
      .setText('⬅️ 돌아가기')
      .setOnClickAction(CardService.newAction()
        .setFunctionName('showSettings'))));
  
  return card.build();
}

/**
 * 매칭 규칙 저장
 */
function saveMatchingRules(e) {
  try {
    const formInputs = e.formInput;
    const config = getConfiguration();
    const calendars = getUserCalendars();
    
    const calendarRules = {};
    
    calendars.forEach((calendar) => {
      const domains = formInputs[`domains_${calendar.id}`];
      const keywords = formInputs[`keywords_${calendar.id}`];
      
      if (domains || keywords) {
        calendarRules[calendar.id] = {
          domains: domains ? domains.split(',').map(d => d.trim()).filter(d => d) : [],
          keywords: keywords ? keywords.split(',').map(k => k.trim()).filter(k => k) : []
        };
      }
    });
    
    config.calendarMatchingRules = {
      calendarRules: calendarRules,
      domainRules: convertToLegacyDomainRules(calendarRules),
      keywordRules: convertToLegacyKeywordRules(calendarRules)
    };
    
    // 설정 저장
    const userProperties = PropertiesService.getUserProperties();
    userProperties.setProperty('CONFIG', JSON.stringify(config));
    
    return CardService.newActionResponseBuilder()
      .setNotification(CardService.newNotification()
        .setText('✅ 매칭 규칙이 저장되었습니다'))
      .setNavigation(CardService.newNavigation()
        .popCard())
      .build();
      
  } catch (error) {
    console.error('Error saving matching rules:', error);
    return showError('규칙 저장 중 오류가 발생했습니다: ' + error.toString());
  }
}

/**
 * 설정 저장
 */
function saveSettings(e) {
  try {
    const formInputs = e.formInput;
    const userProperties = PropertiesService.getUserProperties();
    
    // 기존 설정 가져오기
    const existingConfig = getConfiguration();
    
    const config = {
      provider: formInputs.provider,
      model: formInputs.model,
      defaultCalendar: formInputs.defaultCalendar,
      autoMatchCalendar: formInputs.autoMatchCalendar ? 'true' : 'false',
      enableImageAnalysis: formInputs.enableImageAnalysis ? 'true' : 'false',
      calendarMatchingRules: existingConfig.calendarMatchingRules,
      extractionFields: existingConfig.extractionFields,
      lastUpdated: new Date().toISOString()
    };
    
    // API 키 암호화 저장
    if (formInputs.apiKey && !formInputs.apiKey.includes('•')) {
      const encryptedKey = encryptApiKey(formInputs.apiKey, formInputs.provider);
      userProperties.setProperty(`API_KEY_${formInputs.provider.toUpperCase()}`, encryptedKey);
    }
    
    // 설정 저장
    userProperties.setProperty('CONFIG', JSON.stringify(config));
    
    return CardService.newActionResponseBuilder()
      .setNotification(CardService.newNotification()
        .setText('✅ 설정이 저장되었습니다'))
      .setNavigation(CardService.newNavigation()
        .popCard())
      .build();
      
  } catch (error) {
    console.error('Error saving settings:', error);
    return showError('설정 저장 중 오류가 발생했습니다: ' + error.toString());
  }
}

/**
 * API 키 암호화
 */
function encryptApiKey(apiKey, provider) {
  const encryptionKey = getEncryptionKey();
  const key = encryptionKey + provider;
  let encrypted = '';
  
  for (let i = 0; i < apiKey.length; i++) {
    const charCode = apiKey.charCodeAt(i) ^ key.charCodeAt(i % key.length);
    encrypted += String.fromCharCode(charCode);
  }
  
  return Utilities.base64Encode(encrypted);
}

/**
 * API 키 복호화
 */
function getDecryptedApiKey(provider) {
  const userProperties = PropertiesService.getUserProperties();
  const encryptedKey = userProperties.getProperty(`API_KEY_${provider.toUpperCase()}`);
  
  if (!encryptedKey) {
    throw new Error(`${provider} API 키가 설정되지 않았습니다. 설정에서 API 키를 입력해주세요.`);
  }
  
  const encrypted = Utilities.base64Decode(encryptedKey);
  const encryptionKey = getEncryptionKey();
  const key = encryptionKey + provider;
  let decrypted = '';
  
  for (let i = 0; i < encrypted.length; i++) {
    const charCode = encrypted[i] ^ key.charCodeAt(i % key.length);
    decrypted += String.fromCharCode(charCode);
  }
  
  return decrypted;
}

/**
 * 모델 정보 가져오기
 */
function getModelInfo(provider, model) {
  const info = {
    // OpenAI
    'gpt-5': '최신 GPT-5 모델, 최고 성능과 정확도',
    'gpt-5-mini': 'GPT-5 경량 버전, 빠른 응답',
    'gpt-5-nano': 'GPT-5 초경량 버전, 초고속 처리',
    'gpt-4o': '검증된 GPT-4 옴니 모델, 이미지 분석 지원',
    'gpt-4o-mini': 'GPT-4o 경량 버전',
    'gpt-4-turbo-2024-04-09': 'GPT-4 Turbo, 대용량 컨텍스트',
    'o1': '최신 추론 특화 모델',
    'o1-preview': '추론 특화 모델 프리뷰',
    'o1-mini': 'o1 경량 버전',
    
    // Google
    'gemini-2.5-flash': '최신 Gemini 2.5 Flash, 최적화된 성능',
    'gemini-2.5-pro': 'Gemini 2.5 Pro, 고급 기능',
    'gemini-2.0-flash-thinking-exp': 'Gemini 2.0 사고 과정 모델',
    'gemini-2.0-flash-exp': 'Gemini 2.0 실험 버전',
    'gemini-1.5-pro-002': 'Gemini 1.5 Pro',
    'gemini-1.5-flash-002': 'Gemini 1.5 Flash',
    'gemini-1.5-flash-8b': 'Gemini 1.5 Flash 8B',
    
    // Anthropic
    'claude-4.1-opus': '최신 Claude 4.1 Opus, 최고 성능',
    'claude-4-sonnet': 'Claude 4 Sonnet, 균형잡힌 성능',
    'claude-3-5-sonnet-20241022': 'Claude 3.5 Sonnet',
    'claude-3-5-haiku-20241022': 'Claude 3.5 Haiku',
    'claude-3-opus-20240229': 'Claude 3 Opus',
    'claude-3-sonnet-20240229': 'Claude 3 Sonnet',
    'claude-3-haiku-20240307': 'Claude 3 Haiku'
  };
  
  return info[model] || '모델 정보를 찾을 수 없습니다.';
}

/**
 * 기본 추출 필드 설정
 */
function getDefaultExtractionFields() {
  return {
    event_title: true,
    event_start: true,
    event_end: true,
    event_location: true,
    event_description: true,
    event_attendees: true,
    event_reminders: false,
    event_color: false,
    task_title: true,
    task_notes: true,
    task_due: true,
    task_priority: true,
    task_status: true
  };
}

/**
 * 기본 매칭 규칙
 */
function getDefaultMatchingRules() {
  return {
    domainRules: [],
    keywordRules: [],
    calendarRules: {}
  };
}

/**
 * 레거시 도메인 규칙 변환
 */
function convertToLegacyDomainRules(calendarRules) {
  const domainRules = [];
  
  Object.keys(calendarRules).forEach(calendarId => {
    const rule = calendarRules[calendarId];
    rule.domains.forEach(domain => {
      domainRules.push({
        domain: domain,
        calendar: calendarId
      });
    });
  });
  
  return domainRules;
}

/**
 * 레거시 키워드 규칙 변환
 */
function convertToLegacyKeywordRules(calendarRules) {
  const keywordRules = [];
  
  Object.keys(calendarRules).forEach(calendarId => {
    const rule = calendarRules[calendarId];
    if (rule.keywords.length > 0) {
      keywordRules.push({
        keywords: rule.keywords,
        calendar: calendarId
      });
    }
  });
  
  return keywordRules;
}

/**
 * 추출 필드 설정 페이지
 */
function showExtractionFieldsSettings() {
  const config = getConfiguration();
  const fields = config.extractionFields || getDefaultExtractionFields();
  
  const card = CardService.newCardBuilder()
    .setHeader(CardService.newCardHeader()
      .setTitle('📋 추출 필드 설정')
      .setSubtitle('이메일에서 추출할 정보 선택'));
  
  const section = CardService.newCardSection();
  
  // 이벤트 필드
  section.addWidget(CardService.newTextParagraph()
    .setText('<b>📅 캘린더 이벤트 필드</b>'));
  
  const eventFields = [
    { key: 'event_title', label: '제목' },
    { key: 'event_start', label: '시작 시간' },
    { key: 'event_end', label: '종료 시간' },
    { key: 'event_location', label: '장소' },
    { key: 'event_description', label: '설명' },
    { key: 'event_attendees', label: '참석자' },
    { key: 'event_reminders', label: '알림' },
    { key: 'event_color', label: '색상' }
  ];
  
  eventFields.forEach(field => {
    section.addWidget(CardService.newSelectionInput()
      .setType(CardService.SelectionInputType.CHECK_BOX)
      .setFieldName(field.key)
      .addItem(field.label, 'true', fields[field.key] !== false));
  });
  
  // 작업 필드
  section.addWidget(CardService.newDivider());
  section.addWidget(CardService.newTextParagraph()
    .setText('<b>✅ Google Tasks 필드</b>'));
  
  const taskFields = [
    { key: 'task_title', label: '제목' },
    { key: 'task_notes', label: '메모/설명' },
    { key: 'task_due', label: '마감일' },
    { key: 'task_priority', label: '우선순위' },
    { key: 'task_status', label: '상태' }
  ];
  
  taskFields.forEach(field => {
    section.addWidget(CardService.newSelectionInput()
      .setType(CardService.SelectionInputType.CHECK_BOX)
      .setFieldName(field.key)
      .addItem(field.label, 'true', fields[field.key] !== false));
  });
  
  card.addSection(section);
  
  // 저장 버튼
  card.setFixedFooter(CardService.newFixedFooter()
    .setPrimaryButton(CardService.newTextButton()
      .setText('💾 설정 저장')
      .setOnClickAction(CardService.newAction()
        .setFunctionName('saveExtractionFields')))
    .setSecondaryButton(CardService.newTextButton()
      .setText('⬅️ 돌아가기')
      .setOnClickAction(CardService.newAction()
        .setFunctionName('showSettings'))));
  
  return card.build();
}

/**
 * 추출 필드 저장
 */
function saveExtractionFields(e) {
  try {
    const formInputs = e.formInput;
    const config = getConfiguration();
    
    const extractionFields = {};
    
    // 모든 필드 상태 저장
    ['event_title', 'event_start', 'event_end', 'event_location', 
     'event_description', 'event_attendees', 'event_reminders', 'event_color',
     'task_title', 'task_notes', 'task_due', 'task_priority', 'task_status'].forEach(key => {
      extractionFields[key] = formInputs[key] === 'true';
    });
    
    config.extractionFields = extractionFields;
    
    // 설정 저장
    const userProperties = PropertiesService.getUserProperties();
    userProperties.setProperty('CONFIG', JSON.stringify(config));
    
    return CardService.newActionResponseBuilder()
      .setNotification(CardService.newNotification()
        .setText('✅ 추출 필드 설정이 저장되었습니다'))
      .setNavigation(CardService.newNavigation()
        .popCard())
      .build();
      
  } catch (error) {
    console.error('Error saving extraction fields:', error);
    return showError('설정 저장 중 오류가 발생했습니다: ' + error.toString());
  }
}

/**
 * 설정 초기화 확인
 */
function confirmResetSettings() {
  const card = CardService.newCardBuilder()
    .setHeader(CardService.newCardHeader()
      .setTitle('⚠️ 설정 초기화')
      .setSubtitle('모든 설정이 삭제됩니다'));
  
  const section = CardService.newCardSection()
    .addWidget(CardService.newTextParagraph()
      .setText('정말로 모든 설정을 초기화하시겠습니까?\n\n이 작업은 되돌릴 수 없습니다.'));
  
  section.addWidget(CardService.newButtonSet()
    .addButton(CardService.newTextButton()
      .setText('⬅️ 취소')
      .setOnClickAction(CardService.newAction()
        .setFunctionName('showSettings')))
    .addButton(CardService.newTextButton()
      .setText('🗑️ 초기화')
      .setTextButtonStyle(CardService.TextButtonStyle.FILLED)
      .setBackgroundColor('#FF0000')
      .setOnClickAction(CardService.newAction()
        .setFunctionName('resetAllSettings'))));
  
  card.addSection(section);
  
  return card.build();
}

/**
 * 모든 설정 초기화
 */
function resetAllSettings() {
  const userProperties = PropertiesService.getUserProperties();
  userProperties.deleteAllProperties();
  
  return CardService.newActionResponseBuilder()
    .setNotification(CardService.newNotification()
      .setText('✅ 모든 설정이 초기화되었습니다'))
    .setNavigation(CardService.newNavigation()
      .popToRoot()
      .updateCard(showInitialSetup()))
    .build();
}
/**
 * UIComponents.gs - UI 컴포넌트 및 등록 처리
 * 분석 결과 표시, 개별/전체 등록
 */

/**
 * 분석 결과 카드 생성
 */
function buildAnalysisResultCard(analysisResult, emailContent, categoryMatch) {
  const card = CardService.newCardBuilder()
    .setHeader(CardService.newCardHeader()
      .setTitle('📋 분석 결과')
      .setSubtitle('추출된 일정 및 작업'));
  
  // 이벤트와 작업이 모두 없는 경우
  if ((!analysisResult.events || analysisResult.events.length === 0) &&
      (!analysisResult.tasks || analysisResult.tasks.length === 0)) {
    card.addSection(CardService.newCardSection()
      .addWidget(CardService.newTextParagraph()
        .setText('🔭 추출된 일정이나 작업이 없습니다.\n이메일을 다시 확인해주세요.')));
    
    card.setFixedFooter(CardService.newFixedFooter()
      .setPrimaryButton(CardService.newTextButton()
        .setText('🏠 메인화면')
        .setOnClickAction(CardService.newAction()
          .setFunctionName('buildHomePage'))));
    
    return card.build();
  }
  
  // 이벤트 섹션
  if (analysisResult.events && analysisResult.events.length > 0) {
    analysisResult.events.forEach((event, index) => {
      card.addSection(buildEventEditSection(event, index, categoryMatch));
    });
  }
  
  // 작업 섹션
  if (analysisResult.tasks && analysisResult.tasks.length > 0) {
    analysisResult.tasks.forEach((task, index) => {
      card.addSection(buildTaskEditSection(task, index));
    });
  }
  
  // 전체 등록 버튼
  const actionSection = CardService.newCardSection();
  
  actionSection.addWidget(CardService.newButtonSet()
    .addButton(CardService.newTextButton()
      .setText('✅ 전체 등록')
      .setTextButtonStyle(CardService.TextButtonStyle.FILLED)
      .setOnClickAction(CardService.newAction()
        .setFunctionName('registerAllItems')
        .setParameters({
          analysisResult: JSON.stringify(analysisResult),
          emailContent: JSON.stringify(emailContent),
          categoryMatch: JSON.stringify(categoryMatch)
        })))
    .addButton(CardService.newTextButton()
      .setText('🏠 메인화면')
      .setOnClickAction(CardService.newAction()
        .setFunctionName('buildHomePage'))));
  
  card.addSection(actionSection);
  
  return card.build();
}

/**
 * 이벤트 편집 섹션 생성
 */
function buildEventEditSection(event, index, categoryMatch) {
  const section = CardService.newCardSection()
    .setHeader(`📅 일정 ${index + 1}`);
  
  // 신뢰도 표시
  if (event.confidence) {
    section.addWidget(CardService.newTextParagraph()
      .setText(`신뢰도: ${Math.round(event.confidence * 100)}%`));
  }
  
  // 선택 체크박스
  section.addWidget(CardService.newSelectionInput()
    .setType(CardService.SelectionInputType.CHECK_BOX)
    .setFieldName(`event_select_${index}`)
    .addItem('이 일정 등록', 'true', true));
  
  // 제목
  section.addWidget(CardService.newTextInput()
    .setFieldName(`event_title_${index}`)
    .setTitle('제목')
    .setValue(event.title || ''));
  
  // 시작 시간
  section.addWidget(CardService.newTextInput()
    .setFieldName(`event_datetime_${index}`)
    .setTitle('시작 시간')
    .setValue(formatDateTimeForInput(event.start))
    .setHint('YYYY-MM-DD HH:MM'));
  
  // 종료 시간
  section.addWidget(CardService.newTextInput()
    .setFieldName(`event_end_${index}`)
    .setTitle('종료 시간')
    .setValue(formatDateTimeForInput(event.end))
    .setHint('YYYY-MM-DD HH:MM'));
  
  // 장소
  if (event.location) {
    section.addWidget(CardService.newTextInput()
      .setFieldName(`event_location_${index}`)
      .setTitle('장소')
      .setValue(event.location));
  }
  
  // 설명
  if (event.description) {
    section.addWidget(CardService.newTextInput()
      .setFieldName(`event_description_${index}`)
      .setTitle('설명')
      .setMultiline(true)
      .setValue(event.description));
  }
  
  // 참석자
  if (event.attendees && event.attendees.length > 0) {
    section.addWidget(CardService.newTextInput()
      .setFieldName(`event_attendees_${index}`)
      .setTitle('참석자')
      .setValue(event.attendees.join(', ')));
  }
  
  // 캘린더 선택
  const calendars = getUserCalendars();
  const calendarDropdown = CardService.newSelectionInput()
    .setType(CardService.SelectionInputType.DROPDOWN)
    .setTitle('캘린더')
    .setFieldName(`event_calendar_${index}`);
  
  calendars.forEach(calendar => {
    calendarDropdown.addItem(
      calendar.name,
      calendar.id,
      calendar.id === categoryMatch.calendarId
    );
  });
  
  section.addWidget(calendarDropdown);
  
  // 개별 등록 버튼
  section.addWidget(CardService.newTextButton()
    .setText('📅 이 일정만 등록')
    .setOnClickAction(CardService.newAction()
      .setFunctionName('registerSingleEvent')
      .setParameters({
        eventIndex: index.toString(),
        event: JSON.stringify(event),
        categoryMatch: JSON.stringify(categoryMatch)
      })));
  
  return section;
}

/**
 * 작업 편집 섹션 생성
 */
function buildTaskEditSection(task, index) {
  const section = CardService.newCardSection()
    .setHeader(`✅ 작업 ${index + 1}`);
  
  // 신뢰도 표시
  if (task.confidence) {
    section.addWidget(CardService.newTextParagraph()
      .setText(`신뢰도: ${Math.round(task.confidence * 100)}%`));
  }
  
  // 선택 체크박스
  section.addWidget(CardService.newSelectionInput()
    .setType(CardService.SelectionInputType.CHECK_BOX)
    .setFieldName(`task_select_${index}`)
    .addItem('이 작업 등록', 'true', true));
  
  // 제목
  section.addWidget(CardService.newTextInput()
    .setFieldName(`task_title_${index}`)
    .setTitle('제목')
    .setValue(task.title || ''));
  
  // 메모/설명
  if (task.description || task.notes) {
    section.addWidget(CardService.newTextInput()
      .setFieldName(`task_description_${index}`)
      .setTitle('메모')
      .setMultiline(true)
      .setValue(task.notes || task.description || ''));
  }
  
  // 마감일
  if (task.due) {
    section.addWidget(CardService.newTextInput()
      .setFieldName(`task_due_${index}`)
      .setTitle('마감일')
      .setValue(formatDateForInput(task.due))
      .setHint('YYYY-MM-DD'));
  }
  
  // 우선순위
  const priorityDropdown = CardService.newSelectionInput()
    .setType(CardService.SelectionInputType.DROPDOWN)
    .setTitle('우선순위')
    .setFieldName(`task_priority_${index}`)
    .addItem('높음', 'high', task.priority === 'high')
    .addItem('보통', 'medium', task.priority === 'medium' || !task.priority)
    .addItem('낮음', 'low', task.priority === 'low');
  
  section.addWidget(priorityDropdown);
  
  // 작업 목록 선택
  const taskListDropdown = CardService.newSelectionInput()
    .setType(CardService.SelectionInputType.DROPDOWN)
    .setTitle('작업 목록')
    .setFieldName(`task_list_${index}`)
    .addItem('기본 목록', '@default', true);
  
  // 사용 가능한 작업 목록 추가
  try {
    const taskLists = getTaskLists();
    taskLists.forEach(list => {
      if (list.id !== '@default') {
        taskListDropdown.addItem(list.title, list.id, false);
      }
    });
  } catch (e) {
    console.log('Task lists fetch error:', e);
  }
  
  section.addWidget(taskListDropdown);
  
  // 개별 등록 버튼
  section.addWidget(CardService.newTextButton()
    .setText('✅ 이 작업만 등록')
    .setOnClickAction(CardService.newAction()
      .setFunctionName('registerSingleTask')
      .setParameters({
        taskIndex: index.toString(),
        task: JSON.stringify(task)
      })));
  
  return section;
}

/**
 * 전체 항목 등록
 */
function registerAllItems(e) {
  try {
    const formInputs = e.formInput;
    const analysisResult = JSON.parse(e.parameters.analysisResult || '{}');
    const emailContent = JSON.parse(e.parameters.emailContent || '{}');
    const categoryMatch = JSON.parse(e.parameters.categoryMatch || '{}');
    
    const results = {
      success: [],
      failed: [],
      totalEvents: 0,
      totalTasks: 0
    };
    
    // 이벤트 처리
    if (analysisResult.events) {
      analysisResult.events.forEach((event, index) => {
        if (formInputs[`event_select_${index}`] === 'true') {
          results.totalEvents++;
          
          const updatedEvent = {
            title: formInputs[`event_title_${index}`] || event.title,
            start: parseDateTime(formInputs[`event_datetime_${index}`]) || event.start,
            end: parseDateTime(formInputs[`event_end_${index}`]) || event.end,
            location: formInputs[`event_location_${index}`] || event.location,
            description: formInputs[`event_description_${index}`] || event.description,
            attendees: formInputs[`event_attendees_${index}`] ? 
              formInputs[`event_attendees_${index}`].split(',').map(e => e.trim()) : 
              event.attendees
          };
          
          const calendarId = formInputs[`event_calendar_${index}`] || 
                            categoryMatch.calendarId || 'primary';
          
          try {
            const result = createCalendarEvent(updatedEvent, calendarId);
            if (result.success) {
              results.success.push({
                type: '📅 일정',
                title: updatedEvent.title,
                details: `시간: ${formatDateTime(updatedEvent.start)}`,
                calendar: result.details ? result.details.calendar : calendarId
              });
            } else {
              results.failed.push({
                type: '📅 일정',
                title: updatedEvent.title,
                error: result.error || '알 수 없는 오류'
              });
            }
          } catch (error) {
            results.failed.push({
              type: '📅 일정',
              title: updatedEvent.title,
              error: error.toString()
            });
          }
        }
      });
    }
    
    // 작업 처리
    if (analysisResult.tasks) {
      analysisResult.tasks.forEach((task, index) => {
        if (formInputs[`task_select_${index}`] === 'true') {
          results.totalTasks++;
          
          const updatedTask = {
            title: formInputs[`task_title_${index}`] || task.title,
            due: parseDateTime(formInputs[`task_due_${index}`]) || task.due,
            priority: formInputs[`task_priority_${index}`] || task.priority,
            description: formInputs[`task_description_${index}`] || task.description
          };
          
          const taskListId = formInputs[`task_list_${index}`] || '@default';
          
          try {
            const result = createTask(updatedTask, taskListId);
            if (result.success) {
              results.success.push({
                type: '✅ 작업',
                title: updatedTask.title,
                details: updatedTask.due ? `마감: ${formatDate(updatedTask.due)}` : '마감일 없음',
                method: result.fallback ? '캘린더 리마인더' : 'Tasks'
              });
            } else {
              results.failed.push({
                type: '✅ 작업',
                title: updatedTask.title,
                error: result.error || '알 수 없는 오류'
              });
            }
          } catch (error) {
            results.failed.push({
              type: '✅ 작업',
              title: updatedTask.title,
              error: error.toString()
            });
          }
        }
      });
    }
    
    // 사용자 패턴 저장
    if (emailContent.senderEmail) {
      const domain = emailContent.senderEmail.split('@')[1];
      if (domain && categoryMatch.calendarId) {
        saveUserPattern(domain, categoryMatch.calendarId);
      }
    }
    
    return buildRegistrationResultCard(results);
    
  } catch (error) {
    console.error('Registration error:', error);
    return showError('등록 처리 중 오류: ' + error.toString());
  }
}

/**
 * 개별 이벤트 등록
 */
function registerSingleEvent(e) {
  try {
    const eventIndex = parseInt(e.parameters.eventIndex);
    const event = JSON.parse(e.parameters.event);
    const categoryMatch = JSON.parse(e.parameters.categoryMatch);
    
    const formInputs = e.formInput;
    
    const updatedEvent = {
      title: formInputs[`event_title_${eventIndex}`] || event.title,
      start: parseDateTime(formInputs[`event_datetime_${eventIndex}`]) || event.start,
      end: parseDateTime(formInputs[`event_end_${eventIndex}`]) || event.end,
      location: formInputs[`event_location_${eventIndex}`] || event.location,
      description: formInputs[`event_description_${eventIndex}`] || event.description,
      attendees: formInputs[`event_attendees_${eventIndex}`] ? 
        formInputs[`event_attendees_${eventIndex}`].split(',').map(e => e.trim()) : 
        event.attendees
    };
    
    const calendarId = formInputs[`event_calendar_${eventIndex}`] || 
                      categoryMatch.calendarId || 'primary';
    
    const result = createCalendarEvent(updatedEvent, calendarId);
    
    if (result.success) {
      return showSuccess(`일정 "${updatedEvent.title}"이(가) 등록되었습니다.`);
    } else {
      return showError(`일정 등록 실패: ${result.error}`);
    }
    
  } catch (error) {
    console.error('Single event registration error:', error);
    return showError('일정 등록 중 오류가 발생했습니다: ' + error.toString());
  }
}

/**
 * 개별 작업 등록
 */
function registerSingleTask(e) {
  try {
    const taskIndex = parseInt(e.parameters.taskIndex);
    const task = JSON.parse(e.parameters.task);
    
    const formInputs = e.formInput;
    
    const updatedTask = {
      title: formInputs[`task_title_${taskIndex}`] || task.title,
      description: formInputs[`task_description_${taskIndex}`] || task.description,
      due: parseDateTime(formInputs[`task_due_${taskIndex}`]) || task.due,
      priority: formInputs[`task_priority_${taskIndex}`] || task.priority
    };
    
    const taskListId = formInputs[`task_list_${taskIndex}`] || '@default';
    
    const result = createTask(updatedTask, taskListId);
    
    if (result.success) {
      return showSuccess(`작업 "${updatedTask.title}"이(가) 등록되었습니다.`);
    } else {
      return showError(`작업 등록 실패: ${result.error}`);
    }
    
  } catch (error) {
    console.error('Single task registration error:', error);
    return showError('작업 등록 중 오류가 발생했습니다: ' + error.toString());
  }
}

/**
 * 등록 결과 카드
 */
function buildRegistrationResultCard(results) {
  const card = CardService.newCardBuilder()
    .setHeader(CardService.newCardHeader()
      .setTitle('📋 등록 결과')
      .setSubtitle(`성공: ${results.success.length} / 실패: ${results.failed.length}`));
  
  // 성공한 항목들
  if (results.success.length > 0) {
    const successSection = CardService.newCardSection()
      .setHeader('✅ 등록 성공');
    
    results.success.forEach(item => {
      const widget = CardService.newDecoratedText()
        .setTopLabel(item.type)
        .setText(item.title)
        .setWrapText(true);
      
      let details = item.details;
      if (item.calendar) {
        details += `\n캘린더: ${item.calendar}`;
      }
      if (item.method) {
        details += `\n방법: ${item.method}`;
      }
      
      widget.setBottomLabel(details);
      successSection.addWidget(widget);
    });
    
    card.addSection(successSection);
  }
  
  // 실패한 항목들
  if (results.failed.length > 0) {
    const failSection = CardService.newCardSection()
      .setHeader('❌ 등록 실패');
    
    results.failed.forEach(item => {
      failSection.addWidget(CardService.newDecoratedText()
        .setTopLabel(item.type)
        .setText(item.title)
        .setBottomLabel(`오류: ${item.error}`)
        .setWrapText(true));
    });
    
    card.addSection(failSection);
  }
  
  // 요약 섹션
  const summarySection = CardService.newCardSection()
    .setHeader('📊 요약');
  
  summarySection.addWidget(CardService.newKeyValue()
    .setTopLabel('전체 처리 결과')
    .setContent(`일정: ${results.totalEvents}개 중 ${results.success.filter(s => s.type.includes('일정')).length}개 성공\n` +
                `작업: ${results.totalTasks}개 중 ${results.success.filter(s => s.type.includes('작업')).length}개 성공`)
    .setMultiline(true));
  
  // 완료 버튼
  summarySection.addWidget(CardService.newButtonSet()
    .addButton(CardService.newTextButton()
      .setText('✅ 완료')
      .setOnClickAction(CardService.newAction()
        .setFunctionName('buildHomePage')))
    .addButton(CardService.newTextButton()
      .setText('📧 다른 이메일 분석')
      .setOnClickAction(CardService.newAction()
        .setFunctionName('analyzeCurrentEmail'))));
  
  card.addSection(summarySection);
  
  return card.build();
}

/**
 * 도움말 표시
 */
function showHelp() {
  const card = CardService.newCardBuilder()
    .setHeader(CardService.newCardHeader()
      .setTitle('❓ 도움말')
      .setSubtitle('Smart Schedule 사용법'));
  
  const section = CardService.newCardSection();
  
  section.addWidget(CardService.newTextParagraph()
    .setText('📧 <b>이메일 분석</b>\n' +
      '1. Gmail에서 일정이나 작업이 포함된 이메일을 엽니다.\n' +
      '2. Smart Schedule 사이드바에서 "일정/작업 추출" 버튼을 클릭합니다.\n' +
      '3. 추출된 항목을 확인하고 필요시 수정합니다.\n' +
      '4. "전체 등록" 또는 개별 등록 버튼을 클릭합니다.\n\n' +
      '⚙️ <b>설정</b>\n' +
      '• AI 모델 선택: 최신 AI 모델 중 선택\n' +
      '• 기본 캘린더: 일정이 등록될 기본 캘린더\n' +
      '• 자동 매칭: AI가 적절한 캘린더를 자동 선택\n' +
      '• 이미지 분석: Vision 모델로 이미지 내 일정 추출\n\n' +
      '💡 <b>팁</b>\n' +
      '• 시간 정보가 없는 항목은 작업으로 분류됩니다.\n' +
      '• 신뢰도가 높을수록 추출 정확도가 높습니다.\n' +
      '• AI 제공자별로 API 키를 설정해야 합니다.'));
  
  card.addSection(section);
  
  card.setFixedFooter(CardService.newFixedFooter()
    .setPrimaryButton(CardService.newTextButton()
      .setText('🏠 메인화면')
      .setOnClickAction(CardService.newAction()
        .setFunctionName('buildHomePage'))));
  
  return card.build();
}

/**
 * 사용 통계 표시
 */
function showUsageStats() {
  const stats = getUsageStats();
  
  const card = CardService.newCardBuilder()
    .setHeader(CardService.newCardHeader()
      .setTitle('📊 사용 통계')
      .setSubtitle('Smart Schedule 사용 현황'));
  
  const section = CardService.newCardSection();
  
  section.addWidget(CardService.newKeyValue()
    .setTopLabel('총 분석 횟수')
    .setContent(stats.totalAnalysis.toString())
    .setIcon(CardService.Icon.DESCRIPTION));
  
  section.addWidget(CardService.newKeyValue()
    .setTopLabel('생성된 일정')
    .setContent(stats.eventsCreated.toString())
    .setIcon(CardService.Icon.EVENT));
  
  section.addWidget(CardService.newKeyValue()
    .setTopLabel('생성된 작업')
    .setContent(stats.tasksCreated.toString())
    .setIcon(CardService.Icon.BOOKMARK));
  
  if (stats.lastUsed) {
    section.addWidget(CardService.newKeyValue()
      .setTopLabel('마지막 사용')
      .setContent(formatDateTime(stats.lastUsed))
      .setIcon(CardService.Icon.CLOCK));
  }
  
  card.addSection(section);
  
  card.setFixedFooter(CardService.newFixedFooter()
    .setPrimaryButton(CardService.newTextButton()
      .setText('↩️ 돌아가기')
      .setOnClickAction(CardService.newAction()
        .setFunctionName('buildHomePage'))));
  
  return card.build();
}

/**
 * 사용 통계 가져오기
 */
function getUsageStats() {
  const userProperties = PropertiesService.getUserProperties();
  const stats = JSON.parse(userProperties.getProperty('USAGE_STATS') || '{}');
  
  return {
    totalAnalysis: stats.totalAnalysis || 0,
    eventsCreated: stats.eventsCreated || 0,
    tasksCreated: stats.tasksCreated || 0,
    lastUsed: stats.lastUsed || null,
    firstUsed: stats.firstUsed || new Date().toISOString()
  };
}

/**
 * 사용 통계 업데이트
 */
function updateUsageStats(type) {
  const userProperties = PropertiesService.getUserProperties();
  const stats = JSON.parse(userProperties.getProperty('USAGE_STATS') || '{}');
  
  if (!stats.firstUsed) {
    stats.firstUsed = new Date().toISOString();
  }
  
  stats.lastUsed = new Date().toISOString();
  
  switch (type) {
    case 'analysis':
      stats.totalAnalysis = (stats.totalAnalysis || 0) + 1;
      break;
    case 'event':
      stats.eventsCreated = (stats.eventsCreated || 0) + 1;
      break;
    case 'task':
      stats.tasksCreated = (stats.tasksCreated || 0) + 1;
      break;
  }
  
  userProperties.setProperty('USAGE_STATS', JSON.stringify(stats));
}
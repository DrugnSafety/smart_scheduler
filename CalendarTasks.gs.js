/**
 * CalendarTasks.gs - Google Calendar & Tasks API 통합
 * 캘린더 이벤트 및 작업 생성/관리
 */

/**
 * 사용자의 모든 캘린더 목록 가져오기
 */
function getUserCalendars() {
  try {
    const calendars = CalendarApp.getAllCalendars();
    const calendarList = [];
    
    calendars.forEach(calendar => {
      try {
        calendarList.push({
          id: calendar.getId(),
          name: calendar.getName() || 'Unnamed Calendar',
          color: calendar.getColor() || '#4285F4',
          isPrimary: calendar.isMyPrimaryCalendar(),
          canEdit: calendar.isOwnedByMe()
        });
      } catch (e) {
        console.log('Calendar access error:', e);
      }
    });
    
    // 기본 캘린더를 최상단에 배치
    calendarList.sort((a, b) => {
      if (a.isPrimary) return -1;
      if (b.isPrimary) return 1;
      return (a.name || '').localeCompare(b.name || '');
    });
    
    return calendarList.length > 0 ? calendarList : [{
      id: 'primary',
      name: 'Primary Calendar',
      color: '#4285F4',
      isPrimary: true,
      canEdit: true
    }];
    
  } catch (error) {
    console.error('Error fetching calendars:', error);
    return [{
      id: 'primary',
      name: 'Primary Calendar',
      color: '#4285F4',
      isPrimary: true,
      canEdit: true
    }];
  }
}

/**
 * 캘린더 카테고리 자동 매칭
 */
function matchCalendarCategory(analysisResult, emailContent) {
  const config = getConfiguration();
  const calendars = getUserCalendars();
  const matchingRules = config.calendarMatchingRules || getDefaultMatchingRules();
  
  let suggestedCalendar = config.defaultCalendar || 'primary';
  let matchScore = 0;
  
  if (!emailContent || !emailContent.from) {
    return {
      calendarId: suggestedCalendar,
      confidence: 0,
      availableCalendars: calendars
    };
  }
  
  // 도메인 기반 매칭
  const senderEmail = emailContent.senderEmail || emailContent.from || '';
  const domainMatch = senderEmail.match(/@([^>]+)/);
  const senderDomain = domainMatch ? domainMatch[1] : '';
  
  if (senderDomain && matchingRules.domainRules) {
    for (const rule of matchingRules.domainRules) {
      if (senderDomain.includes(rule.domain)) {
        const matchedCalendar = calendars.find(cal => 
          cal.id === rule.calendar || cal.name.toLowerCase().includes(rule.calendar.toLowerCase())
        );
        if (matchedCalendar) {
          suggestedCalendar = matchedCalendar.id;
          matchScore = 0.7;
          break;
        }
      }
    }
  }
  
  // 키워드 기반 매칭
  const contentText = ((emailContent.subject || '') + ' ' + (emailContent.body || '')).toLowerCase();
  if (matchingRules.keywordRules) {
    for (const rule of matchingRules.keywordRules) {
      const keywordMatch = rule.keywords.some(keyword => 
        contentText.includes(keyword.toLowerCase())
      );
      
      if (keywordMatch) {
        const matchedCalendar = calendars.find(cal => 
          cal.id === rule.calendar || cal.name.toLowerCase().includes(rule.calendar.toLowerCase())
        );
        if (matchedCalendar) {
          suggestedCalendar = matchedCalendar.id;
          matchScore = Math.max(matchScore, 0.8);
        }
      }
    }
  }
  
  // AI 제안 고려
  if (analysisResult && analysisResult.suggestedCalendar) {
    const aiSuggestion = analysisResult.suggestedCalendar.toLowerCase();
    const matchedCalendar = calendars.find(cal => 
      cal.name.toLowerCase().includes(aiSuggestion) ||
      cal.id.toLowerCase().includes(aiSuggestion)
    );
    
    if (matchedCalendar) {
      suggestedCalendar = matchedCalendar.id;
      matchScore = Math.max(matchScore, 0.9);
    }
  }
  
  // 사용자 패턴 학습
  const userPatterns = getUserPatterns();
  if (senderDomain && userPatterns[senderDomain]) {
    const patternCalendar = calendars.find(cal => cal.id === userPatterns[senderDomain]);
    if (patternCalendar) {
      suggestedCalendar = patternCalendar.id;
      matchScore = 1.0;
    }
  }
  
  return {
    calendarId: suggestedCalendar,
    confidence: matchScore,
    availableCalendars: calendars
  };
}

/**
 * 캘린더 이벤트 생성
 */
function createCalendarEvent(eventData, calendarId) {
  try {
    // 입력 데이터 검증
    if (!eventData.title || eventData.title.trim() === '') {
      return { 
        success: false, 
        error: '제목이 비어있습니다' 
      };
    }
    
    // 캘린더 가져오기
    let calendar;
    try {
      calendar = calendarId === 'primary' 
        ? CalendarApp.getDefaultCalendar()
        : CalendarApp.getCalendarById(calendarId);
    } catch (calError) {
      return { 
        success: false, 
        error: `캘린더 접근 실패: ${calError.toString()}` 
      };
    }
    
    if (!calendar) {
      return { 
        success: false, 
        error: `캘린더를 찾을 수 없습니다 (ID: ${calendarId})` 
      };
    }
    
    // 날짜 파싱 및 검증
    let startTime, endTime;
    
    try {
      startTime = new Date(eventData.start);
      if (isNaN(startTime.getTime())) {
        startTime = new Date();
      }
    } catch (dateError) {
      startTime = new Date();
    }
    
    try {
      endTime = eventData.end ? new Date(eventData.end) : new Date(startTime.getTime() + 3600000);
      if (isNaN(endTime.getTime())) {
        endTime = new Date(startTime.getTime() + 3600000);
      }
    } catch (dateError) {
      endTime = new Date(startTime.getTime() + 3600000);
    }
    
    // 시간 순서 검증
    if (endTime < startTime) {
      const temp = endTime;
      endTime = startTime;
      startTime = temp;
    }
    
    // 이벤트 생성 옵션
    const eventOptions = {
      description: eventData.description || '',
      location: eventData.location || ''
    };
    
    // 참석자 처리
    if (eventData.attendees && Array.isArray(eventData.attendees)) {
      const emails = eventData.attendees.map(attendee => {
        const emailMatch = attendee.match(/<(.+?)>/) || attendee.match(/\((.+?)\)/);
        return emailMatch ? emailMatch[1] : attendee;
      }).filter(email => email.includes('@'));
      
      if (emails.length > 0) {
        eventOptions.guests = emails.join(',');
        eventOptions.sendInvites = false;
      }
    }
    
    // 이벤트 생성
    let event;
    try {
      // 종일 이벤트 확인
      if (isAllDayEvent(startTime, endTime)) {
        event = calendar.createAllDayEvent(
          eventData.title,
          startTime,
          eventOptions
        );
      } else {
        event = calendar.createEvent(
          eventData.title,
          startTime,
          endTime,
          eventOptions
        );
      }
    } catch (createError) {
      return { 
        success: false, 
        error: `이벤트 생성 실패: ${createError.toString()}` 
      };
    }
    
    // 사용 통계 업데이트
    updateUsageStats('event');
    
    return { 
      success: true, 
      eventId: event.getId(),
      details: {
        title: eventData.title,
        start: startTime.toISOString(),
        end: endTime.toISOString(),
        calendar: calendar.getName()
      }
    };
    
  } catch (error) {
    console.error('Calendar event error:', error);
    return { 
      success: false, 
      error: `예상치 못한 오류: ${error.toString()}` 
    };
  }
}

/**
 * Google Tasks에 작업 생성
 */
function createTask(taskData, taskListId) {
  try {
    // 입력 데이터 검증
    if (!taskData.title || taskData.title.trim() === '') {
      return { 
        success: false, 
        error: '작업 제목이 비어있습니다' 
      };
    }
    
    taskListId = taskListId || '@default';
    
    // Tasks API 사용 시도
    try {
      const task = {
        title: taskData.title,
        notes: taskData.description || ''
      };
      
      // 마감일 처리
      if (taskData.due) {
        const dueDate = new Date(taskData.due);
        if (!isNaN(dueDate.getTime())) {
          task.due = dueDate.toISOString().split('T')[0] + 'T00:00:00.000Z';
        }
      }
      
      // 우선순위 표시
      if (taskData.priority === 'high') {
        task.title = '⚠️ ' + task.title;
      } else if (taskData.priority === 'low') {
        task.title = '↓ ' + task.title;
      }
      
      // Tasks API 호출
      const createdTask = Tasks.Tasks.insert(task, taskListId);
      
      // 사용 통계 업데이트
      updateUsageStats('task');
      
      return { 
        success: true, 
        taskId: createdTask.id,
        taskListId: taskListId,
        details: {
          title: task.title,
          due: task.due,
          notes: task.notes
        }
      };
      
    } catch (tasksError) {
      console.log('Tasks API failed, using calendar fallback:', tasksError);
      return createTaskAsCalendarReminder(taskData);
    }
    
  } catch (error) {
    console.error('Task creation error:', error);
    return { 
      success: false, 
      error: `작업 생성 오류: ${error.toString()}` 
    };
  }
}

/**
 * Tasks API 대체 - 캘린더 리마인더로 작업 생성
 */
function createTaskAsCalendarReminder(taskData) {
  try {
    const calendar = CalendarApp.getDefaultCalendar();
    let dueDate = new Date();
    
    if (taskData.due) {
      dueDate = new Date(taskData.due);
      if (isNaN(dueDate.getTime())) {
        dueDate = new Date();
      }
    }
    
    // 우선순위 이모지 추가
    let title = '📝 ';
    if (taskData.priority === 'high') {
      title = '‼️ ';
    } else if (taskData.priority === 'low') {
      title = '📌 ';
    }
    title += taskData.title;
    
    // 종일 이벤트로 생성
    const event = calendar.createAllDayEvent(
      title,
      dueDate,
      {
        description: (taskData.description || '') + 
          '\n\n[Smart Schedule로 생성된 작업]'
      }
    );
    
    // 리마인더 추가
    try {
      event.addPopupReminder(480); // 8시간 전
      if (taskData.priority === 'high') {
        event.addPopupReminder(1440); // 하루 전 추가 알림
      }
    } catch (reminderError) {
      console.log('Reminder add failed:', reminderError);
    }
    
    // 사용 통계 업데이트
    updateUsageStats('task');
    
    return { 
      success: true, 
      eventId: event.getId(),
      fallback: true,
      details: {
        title: title,
        due: dueDate.toISOString(),
        calendar: calendar.getName(),
        method: '캘린더 리마인더 (Tasks API 사용 불가)'
      }
    };
    
  } catch (error) {
    return { 
      success: false, 
      error: `캘린더 리마인더 생성 실패: ${error.toString()}` 
    };
  }
}

/**
 * 작업 목록 가져오기
 */
function getTaskLists() {
  try {
    const taskLists = Tasks.Tasklists.list();
    return taskLists.items || [];
  } catch (error) {
    console.error('Error fetching task lists:', error);
    return [];
  }
}

/**
 * 종일 이벤트 여부 확인
 */
function isAllDayEvent(startTime, endTime) {
  const startHour = startTime.getHours();
  const startMinute = startTime.getMinutes();
  const duration = (endTime - startTime) / (1000 * 60 * 60);
  
  return (startHour === 0 && startMinute === 0) && 
         (duration % 24 === 0 || duration === 0);
}

/**
 * 일정 충돌 확인
 */
function checkEventConflicts(eventData, calendarId) {
  try {
    const calendar = calendarId === 'primary' 
      ? CalendarApp.getDefaultCalendar()
      : CalendarApp.getCalendarById(calendarId);
    
    if (!calendar) {
      return { 
        hasConflict: false, 
        conflicts: [],
        error: '캘린더를 찾을 수 없음'
      };
    }
    
    const startTime = new Date(eventData.start);
    const endTime = new Date(eventData.end || eventData.start);
    
    // 날짜 검증
    if (isNaN(startTime.getTime()) || isNaN(endTime.getTime())) {
      return { 
        hasConflict: false, 
        conflicts: [],
        error: '날짜 형식 오류'
      };
    }
    
    // 해당 시간대의 기존 이벤트 검색
    const existingEvents = calendar.getEvents(startTime, endTime);
    
    if (existingEvents.length > 0) {
      const conflicts = existingEvents.map(event => ({
        title: event.getTitle(),
        start: event.getStartTime().toISOString(),
        end: event.getEndTime().toISOString(),
        id: event.getId()
      }));
      
      return {
        hasConflict: true,
        conflicts: conflicts,
        message: `${conflicts.length}개의 일정과 충돌합니다`
      };
    }
    
    return { 
      hasConflict: false, 
      conflicts: [],
      message: '충돌하는 일정 없음'
    };
    
  } catch (error) {
    console.error('Error checking conflicts:', error);
    return { 
      hasConflict: false, 
      conflicts: [],
      error: error.toString()
    };
  }
}

/**
 * 기본 매칭 규칙
 */
function getDefaultMatchingRules() {
  return {
    domainRules: [
      { domain: 'company.com', calendar: 'work' },
      { domain: 'gmail.com', calendar: 'personal' },
      { domain: 'school.edu', calendar: 'school' }
    ],
    keywordRules: [
      { keywords: ['meeting', '미팅', '회의', 'conference'], calendar: 'work' },
      { keywords: ['birthday', '생일', 'party', '파티'], calendar: 'personal' },
      { keywords: ['deadline', '마감', 'due', '제출'], calendar: 'work' },
      { keywords: ['family', '가족', '친구', 'friend'], calendar: 'personal' }
    ]
  };
}

/**
 * 사용자 패턴 가져오기
 */
function getUserPatterns() {
  const userProperties = PropertiesService.getUserProperties();
  try {
    return JSON.parse(userProperties.getProperty('USER_PATTERNS') || '{}');
  } catch (e) {
    return {};
  }
}

/**
 * 사용자 패턴 저장
 */
function saveUserPattern(senderDomain, selectedCalendar) {
  if (!senderDomain || !selectedCalendar) return;
  
  try {
    const userProperties = PropertiesService.getUserProperties();
    const patterns = JSON.parse(userProperties.getProperty('USER_PATTERNS') || '{}');
    
    patterns[senderDomain] = selectedCalendar;
    
    // 최대 100개 패턴만 저장
    const keys = Object.keys(patterns);
    if (keys.length > 100) {
      delete patterns[keys[0]];
    }
    
    userProperties.setProperty('USER_PATTERNS', JSON.stringify(patterns));
  } catch (error) {
    console.log('Pattern save error:', error);
  }
}
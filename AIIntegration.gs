/**
 * AIIntegration.gs - 멀티 AI 모델 통합
 * OpenAI, Anthropic, Google Gemini 지원
 */

// AI Provider 상수
const AI_PROVIDERS = {
  OPENAI: 'openai',
  GOOGLE: 'google',
  ANTHROPIC: 'anthropic'
};

// AI 모델 설정 (최신 모델 포함)
const AI_MODELS = {
  openai: {
    'gpt-4o': { 
      name: 'GPT-4o (최신)', 
      endpoint: 'https://api.openai.com/v1/chat/completions', 
      vision: true 
    },
    'gpt-4o-mini': { 
      name: 'GPT-4o Mini', 
      endpoint: 'https://api.openai.com/v1/chat/completions', 
      vision: true 
    },
    'gpt-4-turbo-2024-04-09': { 
      name: 'GPT-4 Turbo (2024-04)', 
      endpoint: 'https://api.openai.com/v1/chat/completions', 
      vision: true 
    },
    'o1': { 
      name: 'o1 (추론 특화)', 
      endpoint: 'https://api.openai.com/v1/chat/completions', 
      vision: false 
    },
    'o1-preview': { 
      name: 'o1-preview', 
      endpoint: 'https://api.openai.com/v1/chat/completions', 
      vision: false 
    },
    'o1-mini': { 
      name: 'o1-mini', 
      endpoint: 'https://api.openai.com/v1/chat/completions', 
      vision: false 
    }
  },
  google: {
    'gemini-2.0-flash-thinking-exp': { 
      name: 'Gemini 2.0 Flash Thinking (실험)', 
      endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-thinking-exp:generateContent', 
      vision: true 
    },
    'gemini-2.0-flash-exp': { 
      name: 'Gemini 2.0 Flash (실험)', 
      endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent', 
      vision: true 
    },
    'gemini-1.5-pro-002': { 
      name: 'Gemini 1.5 Pro 002', 
      endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro-002:generateContent', 
      vision: true 
    },
    'gemini-1.5-flash-002': { 
      name: 'Gemini 1.5 Flash 002', 
      endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-002:generateContent', 
      vision: true 
    },
    'gemini-1.5-flash-8b': { 
      name: 'Gemini 1.5 Flash 8B', 
      endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-8b:generateContent', 
      vision: true 
    }
  },
  anthropic: {
    'claude-3-5-sonnet-20241022': { 
      name: 'Claude 3.5 Sonnet (최신)', 
      endpoint: 'https://api.anthropic.com/v1/messages', 
      vision: true 
    },
    'claude-3-5-haiku-20241022': { 
      name: 'Claude 3.5 Haiku (최신)', 
      endpoint: 'https://api.anthropic.com/v1/messages', 
      vision: true 
    },
    'claude-3-opus-20240229': { 
      name: 'Claude 3 Opus', 
      endpoint: 'https://api.anthropic.com/v1/messages', 
      vision: true 
    },
    'claude-3-sonnet-20240229': { 
      name: 'Claude 3 Sonnet', 
      endpoint: 'https://api.anthropic.com/v1/messages', 
      vision: true 
    },
    'claude-3-haiku-20240307': { 
      name: 'Claude 3 Haiku', 
      endpoint: 'https://api.anthropic.com/v1/messages', 
      vision: true 
    }
  }
};

/**
 * AI를 사용한 이메일 분석
 */
function analyzeWithAI(emailContent) {
  const config = getConfiguration();
  const provider = config.provider || AI_PROVIDERS.OPENAI;
  const model = config.model || 'gpt-4o';
  
  const prompt = buildAnalysisPrompt(emailContent);
  
  let result;
  try {
    switch (provider) {
      case AI_PROVIDERS.OPENAI:
        result = analyzeWithOpenAI(prompt, emailContent, model, config);
        break;
      case AI_PROVIDERS.GOOGLE:
        result = analyzeWithGemini(prompt, emailContent, model, config);
        break;
      case AI_PROVIDERS.ANTHROPIC:
        result = analyzeWithClaude(prompt, emailContent, model, config);
        break;
      default:
        result = analyzeWithOpenAI(prompt, emailContent, 'gpt-4o', config);
    }
  } catch (error) {
    console.error('AI analysis error:', error);
    return createFallbackAnalysis(emailContent);
  }
  
  return parseAIResponse(result);
}

/**
 * 분석 프롬프트 생성
 */
function buildAnalysisPrompt(emailContent) {
  const currentDate = new Date().toISOString().split('T')[0];
  
  return `
오늘 날짜: ${currentDate}

다음 이메일에서 캘린더 일정(events)과 작업(tasks)을 추출해주세요.
이메일의 보낸 날짜가 아닌, 이메일 내용에서 언급된 실제 일정/작업의 날짜와 시간을 추출하는 것이 중요합니다.

이메일 정보:
- 보낸사람: ${emailContent.senderName || ''} (${emailContent.senderEmail || emailContent.from})
- 제목: ${emailContent.subject}
- 보낸 날짜: ${emailContent.date}

추출 규칙:
1. 일정(Events) 분류 기준:
   - 특정 날짜와 시간이 명시된 경우
   - 회의, 미팅, 약속, 모임 등의 이벤트
   - 장소가 언급된 경우
   - 참석자가 언급된 경우

2. 작업(Tasks) 분류 기준:
   - 마감일만 있고 특정 시간이 없는 경우
   - 해야 할 일, 과제, 숙제 형태
   - 체크리스트 형태의 항목들

3. 날짜/시간 추출:
   - "내일", "다음주 월요일", "이번 금요일" 등의 상대적 날짜를 절대 날짜로 변환
   - 시간이 명시되지 않은 일정은 오전 9시로 기본 설정
   - 종료 시간이 없으면 시작 시간 + 1시간으로 설정

4. 상세 정보 추출:
   - 위치: 주소, 장소명, 온라인 링크(Zoom, Meet 등)
   - 참석자: 이메일 주소가 있으면 포함, 없으면 이름만
   - 설명: 안건, 준비사항, 상세 내용 등 핵심 정보만 간결하게

다음 JSON 형식으로 응답해주세요:
{
  "events": [
    {
      "title": "일정 제목",
      "description": "핵심 정보를 포함한 상세 설명",
      "start": "2024-01-15T14:00:00",
      "end": "2024-01-15T15:00:00",
      "location": "장소 또는 온라인 링크",
      "attendees": ["name1 (email1@example.com)", "name2 (email2@example.com)"],
      "confidence": 0.95
    }
  ],
  "tasks": [
    {
      "title": "작업 제목",
      "description": "작업 상세 내용",
      "due": "2024-01-20",
      "priority": "high|medium|low",
      "confidence": 0.90
    }
  ],
  "suggestedCalendar": "work|personal|family",
  "extractedFromImage": false
}

이메일 본문:
${emailContent.body}
`;
}

/**
 * OpenAI API 호출
 */
function analyzeWithOpenAI(prompt, emailContent, model, config) {
  try {
    const apiKey = getDecryptedApiKey('openai');
    const modelConfig = AI_MODELS.openai[model] || AI_MODELS.openai['gpt-5'];  // 기본값을 gpt-5로
    
    // o1 모델과 GPT-5 시리즈는 system 메시지 처리가 다를 수 있음
    const isO1Model = model.startsWith('o1');
    const isGPT5Model = model.startsWith('gpt-5');
    
    let messages;
    if (isO1Model) {
      messages = [{
        role: 'user',
        content: prompt + '\n\n응답은 반드시 유효한 JSON 형식이어야 합니다.'
      }];
    } else {
      messages = [
        {
          role: 'system',
          content: 'You are a helpful assistant that extracts calendar events and tasks from emails. Always respond in valid JSON format.'
        },
        {
          role: 'user',
          content: prompt
        }
      ];
    }
    
    // 이미지가 있고 Vision 모델인 경우
    if (modelConfig.vision && emailContent.inlineImages && emailContent.inlineImages.length > 0) {
      const userMessageIndex = isO1Model ? 0 : 1;
      messages[userMessageIndex].content = [
        { type: 'text', text: prompt },
        ...emailContent.inlineImages.map(img => ({
          type: 'image_url',
          image_url: {
            url: `data:${img.contentType};base64,${img.data}`,
            detail: 'high'
          }
        }))
      ];
    }
    
    const payload = {
      model: model,
      messages: messages,
      temperature: isO1Model ? 1 : 0.3
    };
    
    // o1 모델이 아닌 경우에만 response_format 추가
    if (!isO1Model) {
      payload.response_format = { type: "json_object" };
    }
    
    const options = {
      method: 'post',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    };
    
    const response = UrlFetchApp.fetch(modelConfig.endpoint, options);
    const result = JSON.parse(response.getContentText());
    
    if (result.error) {
      throw new Error(result.error.message);
    }
    
    return result.choices[0].message.content;
    
  } catch (error) {
    console.error('OpenAI API error:', error);
    throw error;
  }
}

/**
 * Google Gemini API 호출
 */
function analyzeWithGemini(prompt, emailContent, model, config) {
  try {
    const apiKey = getDecryptedApiKey('google');
    const modelConfig = AI_MODELS.google[model] || AI_MODELS.google['gemini-2.5-flash'];  // 기본값을 gemini-2.5-flash로
    
    const parts = [{
      text: prompt
    }];
    
    // Vision 모델이고 이미지가 있는 경우
    if (modelConfig.vision && emailContent.inlineImages && emailContent.inlineImages.length > 0) {
      emailContent.inlineImages.forEach(image => {
        parts.push({
          inlineData: {
            mimeType: image.contentType,
            data: image.data
          }
        });
      });
    }
    
    const payload = {
      contents: [{
        parts: parts
      }],
      generationConfig: {
        temperature: 0.3,
        topK: 1,
        topP: 1,
        maxOutputTokens: 2048
      },
      safetySettings: [
        {
          category: "HARM_CATEGORY_HARASSMENT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        },
        {
          category: "HARM_CATEGORY_HATE_SPEECH",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        },
        {
          category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        },
        {
          category: "HARM_CATEGORY_DANGEROUS_CONTENT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        }
      ]
    };
    
    const options = {
      method: 'post',
      headers: {
        'Content-Type': 'application/json'
      },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    };
    
    const url = `${modelConfig.endpoint}?key=${apiKey}`;
    const response = UrlFetchApp.fetch(url, options);
    const result = JSON.parse(response.getContentText());
    
    if (result.error) {
      throw new Error(result.error.message);
    }
    
    return result.candidates[0].content.parts[0].text;
    
  } catch (error) {
    console.error('Gemini API error:', error);
    throw error;
  }
}

/**
 * Anthropic Claude API 호출
 */
function analyzeWithClaude(prompt, emailContent, model, config) {
  try {
    const apiKey = getDecryptedApiKey('anthropic');
    const modelConfig = AI_MODELS.anthropic[model] || AI_MODELS.anthropic['claude-4-sonnet'];  // 기본값을 claude-4-sonnet으로
    
    const content = [
      { type: 'text', text: prompt }
    ];
    
    // Vision 모델이고 이미지가 있는 경우
    if (modelConfig.vision && emailContent.inlineImages && emailContent.inlineImages.length > 0) {
      emailContent.inlineImages.forEach(image => {
        content.push({
          type: 'image',
          source: {
            type: 'base64',
            media_type: image.contentType,
            data: image.data
          }
        });
      });
    }
    
    const payload = {
      model: model,
      max_tokens: 4096,
      temperature: 0.3,
      messages: [{
        role: 'user',
        content: content
      }],
      system: 'You are a helpful assistant that extracts calendar events and tasks from emails. Always respond in valid JSON format.'
    };
    
    const options = {
      method: 'post',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'Content-Type': 'application/json'
      },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    };
    
    const response = UrlFetchApp.fetch(modelConfig.endpoint, options);
    const result = JSON.parse(response.getContentText());
    
    if (result.error) {
      throw new Error(result.error.message);
    }
    
    return result.content[0].text;
    
  } catch (error) {
    console.error('Claude API error:', error);
    throw error;
  }
}

/**
 * AI 응답 파싱
 */
function parseAIResponse(response) {
  try {
    // JSON 블록이 있는 경우 추출
    const jsonMatch = response.match(/```json\n?([\s\S]*?)\n?```/);
    if (jsonMatch) {
      response = jsonMatch[1];
    }
    
    const parsed = JSON.parse(response);
    
    // 데이터 검증 및 정제
    if (parsed.events) {
      parsed.events = parsed.events.map(validateEvent);
    }
    
    if (parsed.tasks) {
      parsed.tasks = parsed.tasks.map(validateTask);
    }
    
    return parsed;
  } catch (error) {
    console.error('Failed to parse AI response:', error);
    return createFallbackAnalysis();
  }
}

/**
 * 이벤트 데이터 검증
 */
function validateEvent(event) {
  return {
    title: event.title || '제목 없음',
    description: event.description || '',
    start: event.start || new Date().toISOString(),
    end: event.end || event.start || new Date().toISOString(),
    location: event.location || '',
    attendees: Array.isArray(event.attendees) ? event.attendees : [],
    confidence: event.confidence || 0.5
  };
}

/**
 * 작업 데이터 검증
 */
function validateTask(task) {
  return {
    title: task.title || '제목 없음',
    description: task.description || '',
    due: task.due || null,
    priority: task.priority || 'medium',
    confidence: task.confidence || 0.5
  };
}

/**
 * 폴백 분석 결과 생성
 */
function createFallbackAnalysis(emailContent) {
  const result = {
    events: [],
    tasks: [],
    suggestedCalendar: 'primary',
    extractedFromImage: false
  };
  
  if (!emailContent) return result;
  
  const text = (emailContent.subject + ' ' + emailContent.body).toLowerCase();
  
  // 간단한 키워드 기반 추출
  const eventKeywords = ['meeting', '미팅', '회의', 'appointment', '약속', 'conference', '컨퍼런스'];
  const hasEvent = eventKeywords.some(keyword => text.includes(keyword));
  
  if (hasEvent) {
    result.events.push({
      title: emailContent.subject || '미팅',
      description: '이메일에서 추출된 일정',
      start: new Date().toISOString(),
      end: new Date(Date.now() + 3600000).toISOString(),
      location: '',
      attendees: [],
      confidence: 0.3
    });
  }
  
  const taskKeywords = ['task', '작업', 'todo', '할 일', 'deadline', '마감', 'assignment', '과제'];
  const hasTask = taskKeywords.some(keyword => text.includes(keyword));
  
  if (hasTask) {
    result.tasks.push({
      title: emailContent.subject || '작업',
      description: '이메일에서 추출된 작업',
      due: new Date(Date.now() + 86400000).toISOString(),
      priority: 'medium',
      confidence: 0.3
    });
  }
  
  return result;
}

/**
 * 모델 표시 이름 가져오기
 */
function getModelDisplayName(provider, model) {
  if (AI_MODELS[provider] && AI_MODELS[provider][model]) {
    return `${provider.toUpperCase()} - ${AI_MODELS[provider][model].name}`;
  }
  return `${provider} - ${model}`;
}
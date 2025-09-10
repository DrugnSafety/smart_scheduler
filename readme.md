# Smart Schedule & Task Auto-Register v2.3
#### Gmail에서 AI로 일정과 작업을 자동 추출하여 Google Calendar와 Tasks에 등록하는 스마트 어시스턴트

[![Version](https://img.shields.io/badge/version-2.3.0-blue.svg)](https://github.com/smartschedule)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Gmail Add-on](https://img.shields.io/badge/Gmail-Add--on-red.svg)](https://workspace.google.com)

## 🚀 소개

Smart Schedule는 Gmail 이메일에서 AI를 활용하여 일정과 작업을 자동으로 추출하고, Google Calendar와 Google Tasks에 등록해주는 Gmail Add-on입니다.

### 주요 특징
- 🤖 **최신 AI 모델 지원**: GPT-4o, Gemini 2.0, Claude 3.5
- 📧 **스마트 이메일 분석**: 일정과 작업 자동 추출
- 📅 **지능형 캘린더 매칭**: 이메일 내용 기반 자동 분류
- 🖼️ **이미지 분석**: 첨부 이미지에서 정보 추출
- ✏️ **편집 가능**: 추출된 정보 수정 후 등록
- 🔒 **보안**: API 키 암호화 저장

## 📋 목차

- [설치 방법](#-설치-방법)
- [초기 설정](#-초기-설정)
- [사용 방법](#-사용-방법)
- [고급 설정](#-고급-설정)
- [지원 AI 모델](#-지원-ai-모델)
- [문제 해결](#-문제-해결)
- [개발자 가이드](#-개발자-가이드)

## 📦 설치 방법

### 1. Google Apps Script 프로젝트 생성

1. [Google Apps Script](https://script.google.com) 접속
2. 새 프로젝트 생성
3. 프로젝트 이름을 "Smart Schedule"로 변경

### 2. 코드 복사

각 파일을 생성하고 코드를 복사합니다:

```
Code.gs
Configuration.gs
AIIntegration.gs
CalendarTasks.gs
UIComponents.gs
GmailTriggers.gs
Helpers.gs
appsscript.json
```

### 3. API 서비스 활성화

프로젝트 설정에서 다음 서비스를 활성화:
- Calendar API v3
- Gmail API v1
- Tasks API v1
- Drive API v2

### 4. Gmail Add-on 배포

1. 배포 > 새 배포
2. 유형: Gmail 부가기능
3. 설명 입력 후 배포
4. Gmail에서 부가기능 설치

## 🎯 초기 설정

### 처음 실행 시 자동으로 표시되는 설정 화면

1. **AI 제공자 선택**
   - OpenAI
   - Google Gemini
   - Anthropic Claude

2. **API 키 입력**
   - 선택한 AI 서비스의 API 키 입력
   - API 키 얻는 방법:
     - OpenAI: https://platform.openai.com/api-keys
     - Google: https://makersuite.google.com/app/apikey
     - Anthropic: https://console.anthropic.com/

3. **기본 캘린더 선택**
   - 일정이 등록될 기본 캘린더 선택

## 💡 사용 방법

### 기본 사용법

1. **Gmail에서 이메일 열기**
   - 일정이나 작업이 포함된 이메일 선택

2. **Smart Schedule 실행**
   - 사이드바에서 Smart Schedule 클릭
   - "일정/작업 추출" 버튼 클릭

3. **추출 결과 확인**
   - AI가 추출한 일정과 작업 확인
   - 신뢰도 점수 확인

4. **편집 (선택사항)**
   - 각 항목의 제목, 시간, 장소 등 수정 가능
   - 체크박스로 등록할 항목 선택

5. **등록**
   - 개별 등록: 각 항목의 "등록" 버튼
   - 전체 등록: 하단의 "전체 등록" 버튼

### 추출되는 정보

**📅 캘린더 일정**
- 제목
- 시작/종료 시간
- 장소
- 참석자
- 설명

**✅ 작업 (Tasks)**
- 제목
- 마감일
- 우선순위
- 메모

## ⚙️ 고급 설정

### 캘린더 매칭 규칙

각 캘린더별로 자동 분류 규칙을 설정할 수 있습니다.

1. 설정 > 고급 설정 > 매칭 규칙 설정
2. 각 캘린더별 설정:
   - **도메인**: company.com, partner.com
   - **키워드**: 회의, 미팅, 프로젝트

예시:
```
업무 캘린더:
- 도메인: company.com, client.com
- 키워드: meeting, 회의, 프로젝트

개인 캘린더:
- 도메인: gmail.com, naver.com
- 키워드: 생일, 약속, 모임
```

### 추출 필드 설정

필요한 필드만 선택하여 추출할 수 있습니다.

- 설정 > 고급 설정 > 추출 필드 설정
- 필요한 필드 체크/해제

## 🤖 지원 AI 모델

### OpenAI
- **GPT-4o** (최신): 가장 빠르고 정확한 모델
- **GPT-4o Mini**: 경량 버전
- **o1 시리즈**: 추론 특화 모델

### Google Gemini
- **Gemini 2.0 Flash**: 최신 실험 모델
- **Gemini 1.5 Pro/Flash**: 안정적인 프로덕션 모델
- **Gemini 1.5 Flash 8B**: 초경량 고속 모델

### Anthropic Claude
- **Claude 3.5 Sonnet**: 최신, 뛰어난 추론
- **Claude 3.5 Haiku**: 빠르고 효율적
- **Claude 3 시리즈**: 검증된 성능

## 🔧 문제 해결

### 자주 발생하는 문제

| 문제 | 원인 | 해결 방법 |
|------|------|-----------|
| API 키 오류 | 잘못된 키 입력 | 설정에서 API 키 재입력 |
| 일정 추출 실패 | 이메일 형식 문제 | 명확한 날짜/시간 포함 확인 |
| 캘린더 등록 실패 | 권한 부족 | Calendar API 권한 재승인 |
| Tasks 등록 실패 | API 비활성화 | 자동으로 캘린더 리마인더로 등록 |
| 초기 설정 미표시 | 캐시 문제 | 부가기능 새로고침 |

### 디버깅

Apps Script 편집기에서 디버깅:
```javascript
// 디버그 정보 확인
debugInfo();

// 테스트 분석 실행
testAnalysis();
```

## 👨‍💻 개발자 가이드

### 프로젝트 구조

```
Smart-Schedule/
├── Code.gs              # 메인 진입점
├── Configuration.gs     # 설정 관리
├── AIIntegration.gs     # AI 모델 통합
├── CalendarTasks.gs     # Google API 통합
├── UIComponents.gs      # UI 컴포넌트
├── GmailTriggers.gs     # Gmail 이벤트
├── Helpers.gs          # 유틸리티
└── appsscript.json     # 프로젝트 설정
```

### 주요 함수

```javascript
// 홈페이지 빌드
buildHomePage()

// 이메일 분석
analyzeCurrentEmail(e)

// AI 분석 실행
analyzeWithAI(emailContent)

// 캘린더 이벤트 생성
createCalendarEvent(eventData, calendarId)

// 작업 생성
createTask(taskData, taskListId)
```

### 커스터마이징

1. **새 AI 모델 추가**
```javascript
// AIIntegration.gs
const AI_MODELS = {
  openai: {
    'new-model': { 
      name: 'New Model', 
      endpoint: 'https://api.openai.com/...',
      vision: true 
    }
  }
};
```

2. **추가 필드 추출**
```javascript
// buildAnalysisPrompt() 수정
"newField": "추출할 새 필드"
```

## 📊 성능

- 이메일 분석: ~3초
- 이미지 분석: ~5초
- 일정 등록: <1초
- 정확도: 90% 이상

## 🔒 보안

- API 키 암호화 저장 (XOR + Base64)
- 사용자별 데이터 격리
- HTTPS 통신
- 최소 권한 원칙

## 📝 라이선스

MIT License - 자유롭게 사용 및 수정 가능

## 🤝 기여

기여를 환영합니다!

1. Fork
2. Feature branch 생성
3. Commit
4. Push
5. Pull Request

## 📞 지원

- **이슈**: [GitHub Issues](https://github.com/smartschedule/issues)
- **이메일**: support@smartschedule.app
- **문서**: [Wiki](https://github.com/smartschedule/wiki)

## 🎉 감사의 말

이 프로젝트를 사용해주셔서 감사합니다. 
피드백과 제안은 언제나 환영합니다!

---

**Made with ❤️ by Smart Schedule Team**

*Last Updated: 2024.01.20*
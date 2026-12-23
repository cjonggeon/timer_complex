# Timer Complex

여러 타이머를 이어서 실행하고 알림을 원하는 대로 바꿀 수 있는 개인용 타이머 웹 앱입니다.

## 기능

- 시/분/초 타이머, 일시정지, 새로고침 후 복원
- 자주 쓰는 시간을 프리셋으로 저장
- 알림: 효과음 5종 또는 내 오디오 파일, 진동 패턴, 기기 알림
- 설정에서 켜는 추가 기능
  - 밀리초 단위 설정
  - 프로그램: 프리셋을 순서대로 실행. 단계마다 자동으로 넘어갈지, 확인을 누른 뒤 넘어갈지 선택

## 실행

Node.js LTS가 필요합니다.

```
npm install
npm run dev       # 개발 서버
npm test          # 단위 테스트
npm run build     # 타입 검사 후 dist/에 빌드
npm run preview   # 빌드 결과 확인
```

PowerShell에서 `npm` 실행이 정책 때문에 막히면 `npm.cmd`를 사용하세요.

## 구조

| 폴더 | 역할 |
| --- | --- |
| `src/domain` | 타이머 엔진과 데이터 모델. React에 의존하지 않음 |
| `src/storage` | 저장소. 서버를 붙일 때는 `Repository` 인터페이스를 새로 구현 |
| `src/alerts` | 소리, 진동, 기기 알림 |
| `src/clock` | 시계 화면. 새 테마는 `ClockFaceProps`를 받는 컴포넌트로 추가 |
| `src/hooks`, `src/components` | 상태 연결과 화면 |

## 배포

`main` 브랜치에 push하면 GitHub Actions가 테스트와 빌드를 거쳐 GitHub Pages에 배포합니다. 처음 한 번은 저장소의 Settings → Pages에서 Source를 **GitHub Actions**로 바꿔야 합니다.

## 알아둘 점

- 휴대폰 화면을 끄거나 다른 앱으로 이동하면 알림이 늦거나 울리지 않을 수 있습니다. 앱을 보고 있는 동안에는 화면이 꺼지지 않게 유지합니다.
- 프리셋과 설정은 브라우저마다 따로 저장되며, 브라우저 데이터를 지우면 사라집니다.

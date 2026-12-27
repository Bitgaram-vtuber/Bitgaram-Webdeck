# Bitgaram WebDeck

**🇰🇷 한국어** | [🇺🇸 English](./README.en.md)

> **Stream Deck 없이, 이미 가진 스마트폰을 OpenDeck 무선 버튼 덱으로 쓰세요.**
> 하드웨어 구매도, 별도의 Node.js 설치도 필요 없습니다.

### 이게 뭐냐면요 — 먼저 인사부터 드릴게요!

안녕하세요! 실제로 방송을 진행하고 있는 **버튜버 빛가람**입니다.

저는 **궁금한 게 많고, 불편한 게 보이면 그냥 직접 만들어 버리는 사람**이에요.
거창하게 돌려 말하는 것보다 **속 시원하게 솔직히 말하는 편**이고, 부담 없이 쉬어 가는 편안한 방송을 좋아합니다.
무엇보다 **작게라도 누군가에게 도움이 되고, 기여하고 선행하는 일**을 진심으로 좋아해서 — 혼자 쓰기 아까운 건 이렇게 무료 오픈소스로 아낌없이 나누고 있어요.

**Bitgaram WebDeck**은 제 방송에서 직접 쓰려고 만든 **OpenDeck용 스마트폰 무선 버튼 덱 플러그인**입니다.
서랍 속에서 먼지 쌓이던 남는 폰이나 태블릿, 오늘부터 **장면 전환 · 마이크 음소거 · 효과음 전용 서브 덱**으로 취업시켜 주세요!
**괜히 20만 원짜리 장비부터 지르기 전에, 일단 책상 위 폰으로 3분만 써 보세요 — 생각보다 꽤 든든할 거예요! 😉**

> **[Windows용 `BitgaramWebDeck-Setup-1.0.0.exe` 바로 다운로드](https://github.com/Bitgaram-vtuber/Bitgaram-Webdeck/releases/download/Bitgaram_Webdeck_Release/BitgaramWebDeck-Setup-1.0.0.exe)** · [전체 릴리즈 페이지 보기](https://github.com/Bitgaram-vtuber/Bitgaram-Webdeck/releases)

```text
1. 설치  →  2. OpenDeck 실행  →  3. 폰 서버 켜기  →  4. QR/코드 연결  →  5. 바로 사용
```

> **일반 사용자라면 개발자 내용은 건너뛰세요!**
> 아래 **[4장 설치 방법](#4-webdeck-플러그인-설치--삭제--업데이트)** → **[5장 3분 만에 시작하기](#5-3분-만에-시작하기)** 두 곳만 따라 하시면 코딩·명령어 없이 바로 쓸 수 있습니다.
> *(Windows 사용자라면 `Releases`에서 `BitgaramWebDeck-Setup-1.0.0.exe` 하나만 내려받아 실행하면 됩니다!)*

## 한눈에 보기

| 항목 | 내용 |
| --- | --- |
| **Stream Deck 대체** | 물리 버튼 장치 없이, 스마트폰 화면으로 OpenDeck 덱 조작 |
| **Stream Deck 플러그인 호환** | OpenDeck에 설치한 Stream Deck SDK v2(`.sdPlugin`) 액션을 폰 버튼으로 실행 |
| **직접 확장 가능** | `.sdPlugin` 형식으로 만든 커스텀 플러그인을 OpenDeck에 올려 폰에서 실행 |
| **버튜버 · 방송 서브 덱** | 남는 폰을 장면 전환 · 음소거 · 효과음 전용 보조 덱으로 활용 |
| **설치가 간단** | 설치 프로그램 실행 또는 폴더 복사만 하면 끝 (Node.js · adb 내장) |
| **연결이 간단** | QR 스캔, 8자리 코드 입력, USB 케이블(Android) 모두 지원 |
| **여러 폰 동시 사용** | 스마트폰 여러 대가 같은 덱을 함께 보고 조작 |
| **폰에서 바로 편집** | 버튼 개수 · 크기(50–200%) · 순서 · 이름 · 페이지를 폰 화면에서 바로 변경 |
| **PC 제어 화면** | OpenDeck을 켜면 전용 관리 창이 자동으로 열림 |

### “스트림덱은 무조건 필수템”? 솔직히, 그건 아닙니다!

방송 세팅을 검색해 보면 거의 공식처럼 **Stream Deck** 추천이 나오죠. 저도 처음엔 *“이거 없으면 방송 못 하나?”* 싶었어요.
분명 완성도가 높고 잘 만든 장비지만, **“무조건 필수템”이라고 단정하기엔 몇 가지 현실적인 이야기가 있습니다.**

1. **생각보다 큰 가격 부담:** 15키 모델 하나만 해도 **20만 원 안팎**, 키가 더 많거나 다이얼이 달린 모델은 그보다 훨씬 비쌉니다. 방송을 막 시작했거나 취미로 하는 분, 학생분들에겐 솔직히 가볍게 지르기 어려운 가격이에요.
2. **“왜 다들 이거만 추천할까?” — 속 시원하게 말하면:** Stream Deck은 방송 장비 시장에서 워낙 인지도 1위인 데다 **광고 · 스폰서 · 제품 협찬 · 제휴 링크**까지 겹쳐서 유튜브와 방송 화면에 정말 자주 보입니다. 그러다 보니 *“다들 쓰니까 없으면 안 되나?”* 싶기 딱 좋은 분위기예요. (막상 써 보면 내 방송에서 꼭 필요한 버튼은 몇 개 안 될 때도 많거든요!)
3. **고정된 키 개수:** 물리 버튼이라 쓰다 보면 버튼이 금방 모자라는데, 늘리려면 결국 더 큰 모델을 새로 사야 합니다.

그래서 **“굳이 처음부터 20만 원을 쓰기보다, 이미 가진 폰으로 무료부터 먼저 써 보면 어떨까?”** 싶어서 만들었습니다.
한 번만 속는 셈 치고 책상 위 폰을 연결해 눌러 보세요. *“어? 이 정도면 진짜 괜찮은데?”* 싶은 순간이 꽤 빨리 옵니다!

- **버튼이 부족하면?** 페이지를 늘려 좌우로 쓱 스와이프하면 됩니다. (추가 비용 0원, 눈치도 0원)
- **버튼이 작아 불편하면?** 키 크기를 최대 `200%`까지 대왕 버튼으로 키워 보세요.
- **터치가 밋밋하면?** 버튼을 누를 때마다 짧은 진동으로 *“잘 눌렸어!”* 하고 알려 줘요.
- **서브 덱이 하나 더 필요하면?** 서랍 속 남는 폰 하나 더 꺼내시면 됩니다. 여러 폰이 동시에 붙어도 안 싸워요!

| 항목 | Stream Deck 하드웨어 | WebDeck + OpenDeck |
| --- | --- | --- |
| 장비 비용 | 15키 기준 20만 원 안팎 (모델별 상이) | **0원** (이미 가진 폰 · PC) |
| 프로그램 비용 | 공식 앱 | OpenDeck · WebDeck 모두 **무료 오픈소스** |
| 계정 · 구독 | — | 계정 가입 · 구독 · 인앱 결제 없음 |
| 준비물 | 장치 구매 + 케이블 | 이미 가진 폰 (USB 케이블은 선택) |
| 키 확장 | 더 큰 모델 추가 구매 | 페이지 추가 · 행/열 확장 (무료) |

> **오해하지 마세요!** Stream Deck 자체가 나쁘다는 얘기는 절대 아닙니다. 물리 버튼의 묵직한 손맛, 화면을 안 보고도 손이 기억하는 키 위치, 전용 다이얼 하드웨어가 꼭 필요하다면 여전히 최고의 선택이에요.
> 다만 **예산이 부담되거나 “내 방송에서 정말 많이 쓸까?” 궁금하신 분**이라면, 무료 조합으로 먼저 편하게 써 보고 그때 결정하셔도 절대 늦지 않아요!

### 앞으로 더 해 보고 싶은 것들

지금도 실사용은 충분하지만, 시간이 허락하는 대로 하나씩 더 다듬어 보고 싶습니다.

> **솔직한 안내:** 본업인 방송이 우선이라 업데이트가 늦어질 수 있고, 아래 기능들은 구현을 보장할 수 없습니다. 그래도 할 수 있는 만큼 꾸준히 챙겨 보겠습니다.

- **다이얼(엔코더) 지원** — Stream Deck+의 다이얼 액션(모델 줌 · 회전, 볼륨 등)을 폰 UI에서도 쓸 수 있게 연구해 볼 예정입니다.
- **USB 전용(로컬) 모드** — USB로 연결된 폰은 코드 입력 없이 바로 접속하고, Wi‑Fi 연결은 차단하는 옵션을 고민 중입니다.
- **전용 안드로이드 앱(APK)** — 브라우저 대신 앱으로 더 매끄럽게 쓸 수 있게 만들어 보고 싶습니다. (지금은 브라우저의 "홈 화면에 추가"로 전체 화면 사용 가능)
- **불편한 점 빠른 개선** — 버그나 아이디어는 언제든 저장소 Issue에 편하게 남겨 주세요.

---

## 차례

1. [왜 WebDeck인가요](#1-왜-webdeck인가요)
2. [기능 한눈에 보기](#2-기능-한눈에-보기)
3. [OpenDeck 기본 사용법](#3-opendeck-기본-사용법)
4. [WebDeck 플러그인 설치 · 삭제 · 업데이트](#4-webdeck-플러그인-설치--삭제--업데이트)
5. [3분 만에 시작하기](#5-3분-만에-시작하기)
6. [폰으로 접속하는 4가지 방법](#6-폰으로-접속하는-4가지-방법)
7. [폰 화면 완전 정복](#7-폰-화면-완전-정복)
8. [PC 제어 화면 (웹덱 앱)](#8-pc-제어-화면-웹덱-앱)
9. [USB 케이블로 접속하기 (Android)](#9-usb-케이블로-접속하기-android)
10. [문제 해결](#10-문제-해결)
11. [환경 변수 전체 목록](#11-환경-변수-전체-목록)
12. [폴더 구성과 배포본](#12-폴더-구성과-배포본)
13. [개발자 빌드와 구조](#13-개발자-빌드와-구조)
14. [라이선스 · 오픈소스 감사 인사](#14-라이선스--오픈소스-감사-인사)

---

## 1. 왜 WebDeck인가요

- **하드웨어 비용 0원** — 새 장치 없이 가진 스마트폰으로 바로 시작합니다.
- **OpenDeck 액션 그대로** — OpenDeck에 설정해 둔 동작과 키 이미지 · 제목 · 밝기를 폰에 실시간으로 표시합니다.
- **Stream Deck SDK v2 호환** — OpenDeck에 설치한 호환 플러그인 액션을 폰 버튼에 그대로 배치할 수 있습니다.
- **고해상도 큰 화면** — 폰의 선명한 화면을 넓게 쓰고, 페이지 스와이프로 빠르게 넘깁니다.
- **폰에서 즉시 편집** — PC를 다시 열지 않고 행/열, 키 크기, 순서, 이름, 페이지를 바꿉니다.
- **가벼운 설치 & USB 지원** — Node.js · adb가 내장되어 있고, Wi‑Fi 없이도 USB 케이블(Android)로 연결됩니다.
- **깔끔한 종료** — 제어 화면의 `서버 종료` 버튼 하나로 두 서버와 백그라운드를 함께 정리합니다.

### 버튜버 · 인터넷 방송 활용 팁

- **페이지 분리:** `장면`, `음소거`, `효과음`, `BGM`처럼 페이지를 나누고 좌우 스와이프로 넘기세요.
- **실수 방지:** 행 · 열을 줄이고 키 크기를 키워(최대 `200%`) 핵심 버튼을 크게 만들면 방송 중에도 빗나가지 않습니다. 집중 모드(`⛶`)로 조절 바도 숨길 수 있습니다.
- **역할 분담:** 여러 폰이 동시에 같은 덱을 볼 수 있어 스트리머용 · 보조용으로 나눠 쓰기 좋습니다.
- **USB + 화면 유지:** 방송 PC에 Wi‑Fi가 없다면 USB 연결과 `화면 항상 켜기`를 함께 켜 두세요.
- **코드 노출 주의:** 8자리 덱 주소 코드가 방송 화면에 잡히지 않게 조심하고, 노출됐다면 제어 화면에서 `새 주소 만들기`로 즉시 교체하세요.
- **방송 전 체크:** 남는 폰은 방해 금지를 켜 두고, 방송 중에는 편집 모드를 꺼 두는 게 안전합니다.

### VTube Studio · Warudo 플러그인 지원

| 프로그램 | 폰 덱에서 되는 것 | 준비 방법 |
| --- | --- | --- |
| **VTube Studio** | 모델 변경, 핫키(표정 · 애니메이션 · 토글), 아이템 토글, 모델 이동 · 크기 조절 (버튼 액션) | OpenDeck에 플러그인 설치 → VTube Studio에서 Stream Deck 접근 허용 → 덱에 액션 배치 |
| **Warudo** | `Trigger`, `Toggle`, `Message` 액션 | OpenDeck에 플러그인 설치 → Warudo 블루프린트의 `On Stream Deck` 노드와 Receiver Name 연결 |

> **알아 두세요:** OpenDeck이 지원하는 Stream Deck SDK 호환 플러그인만 동작합니다. Elgato 공식 앱 전용이거나 OS 종속 플러그인은 동작하지 않을 수 있으며, 다이얼 · 터치스트립 전용 액션은 현재 버튼 덱에서 쓸 수 없습니다. Warudo 플러그인은 Windows용입니다.

---

## 2. 기능 한눈에 보기

### 접속

| 기능 | 설명 |
| --- | --- |
| QR 스캔 | 제어 화면의 QR을 폰 카메라로 찍으면 바로 열림 |
| 주소 + 코드 | `http://<PC IP>:3000/`만 열고 **8자리 덱 주소 코드** 입력 |
| 주소에 코드 | `http://<PC IP>:3000/<코드>` 또는 `.../d/<코드>` |
| 입력 편의 | 대소문자 · 공백 · 하이픈 구분 없음 |
| USB 디버깅 | Android 케이블 연결 시 덱 자동 열림 (서버가 켜져 있을 때) |
| USB 테더링 | 개발자 옵션 없이 USB 네트워크 주소로 접속 |
| USB 부가 기능 | `폰에서 열기`, `화면 항상 켜기`, `USB 다시 확인` |
| 홈 화면 추가 | 폰 브라우저 메뉴의 "홈 화면에 추가"로 전체 화면 사용 |

### 덱 사용

| 기능 | 설명 |
| --- | --- |
| OpenDeck · 호환 플러그인 | 배치한 액션과 키 이미지 · 제목 · 밝기를 그대로 표시 |
| 여러 폰 동시 사용 | 하나의 덱을 여러 폰이 함께 보고 조작 |
| 페이지 & 스와이프 | 여러 페이지, 좌우 스와이프 또는 페이지 칩으로 이동 |
| 집중 모드 · 진동 · 테마 | 조절 바 숨김(`⛶`), 짧은 진동(ON/OFF), 다크/라이트 테마 |
| 화면 유지 · 자동 재연결 | 브라우저 허용 시 화면 꺼짐 방지, 끊기면 자동 재시도 |

### 폰에서 바로 편집

| 기능 | 설명 |
| --- | --- |
| 행 / 열 | `1×1`(1개) ~ `8×8`(64개) |
| 키 크기 | `50%` ~ `200%` (10% 단위) |
| 편집 모드 | 키 선택, 위치 바꾸기, 키 이름 지정 (최대 24글자) |
| 페이지 관리 | 추가, 이름 변경, 순서 이동, 복제, 삭제, 전체 초기화 |
| 자동 저장 | 변경 즉시 저장되어 다음에도 그대로 유지 |

### 보안과 종료

| 기능 | 설명 |
| --- | --- |
| 덱 주소 코드 | 주소를 알아도 코드나 유효한 세션이 없으면 접속 불가 |
| 새 주소 만들기 | 코드 교체 + 기존 연결 기기 일괄 해제 |
| 기기별 연결 해제 | 연결된 기기 목록에서 하나씩 끊기 |
| 서버 종료 / OpenDeck 종료 | 폰 서버(`3000`), 제어 화면 서버(`3001`), 제어 창을 함께 정리 |

---

## 3. OpenDeck 기본 사용법

> **잠깐, OpenDeck이 뭔가요?**
> **OpenDeck**은 엘가토(Elgato)의 **Stream Deck 공식 앱을 대신할 수 있는 무료 오픈소스(`GPL-3.0`) 데스크톱 프로그램**이에요.
>
> - **역할:** 버튼 하나를 눌렀을 때 OBS 장면 전환, 마이크 음소거, 단축키 입력, VTube Studio 표정 바꾸기 같은 **“실제 동작”을 실행해 주는 두뇌** 역할을 합니다.
> - **장점:** 무료이고 광고·구독이 없으며, Windows · macOS · Linux에서 다 돌아갑니다. Stream Deck용 플러그인(SDK v2, `.sdPlugin`)도 상당수 그대로 가져다 쓸 수 있어요.
> - **WebDeck과의 관계:** **OpenDeck(두뇌)**이 동작을 관리하고, **Bitgaram WebDeck(손)**이 스마트폰을 무선 버튼 판으로 연결해 줍니다. 그래서 WebDeck을 쓰려면 OpenDeck이 먼저 켜져 있어야 해요!

OpenDeck이 처음이어도 괜찮습니다. 아래 순서대로 기본 흐름만 익히면 금방 쓸 수 있어요.

### 3-1. OpenDeck 설치하기

무료 오픈소스(`GPL-3.0`) 덱 프로그램입니다. [GitHub Releases](https://github.com/nekename/OpenDeck/releases/latest)에서 최신 버전을 내려받으세요.

| OS | 설치 방법 |
| --- | --- |
| **Windows** | `.exe` 또는 `.msi` 설치 파일을 실행해 마법사를 따라 합니다. |
| **macOS** | `.dmg`(또는 `.tar.gz`)를 열어 **Applications**로 옮깁니다. 보안 경고가 뜨면 Finder에서 우클릭 → **열기**를 한 번 눌러 주세요. |
| **Linux** | 릴리스 패키지, Arch `opendeck` 패키지(AUR 포함), Flatpak(Flathub) 또는 아래 스크립트 사용 (설치 후 udev 규칙 적용을 위해 재시작 권장). |

```bash
curl -sSL https://raw.githubusercontent.com/nekename/OpenDeck/main/install_opendeck.sh | bash
```

- Windows 전용 플러그인을 macOS/Linux에서 쓰려면 **Wine**이 필요할 수 있습니다.
- 실제 Stream Deck 하드웨어는 없어도 됩니다. WebDeck이 스마트폰을 가상 장치로 등록해 줍니다.

### 3-2. 화면 구성

| 위치 | 하는 일 |
| --- | --- |
| 가운데 버튼 판 | 선택한 장치(덱)의 키 배치 |
| 액션 목록 | 원하는 액션을 키 칸으로 **끌어다 놓아** 배치 |
| 오른쪽 위 드롭다운 | 장치 선택 / 프로필 선택 |
| Plugins 탭 | 플러그인 스토어, 설치 · 제거 |
| Settings | 버전 확인, 설정 · 로그 폴더 열기, 자동 실행, 백업 · 복원(v2.12+) |

### 3-3. 키에 액션 넣기

1. 장치 목록에서 **`bitgaram-webdeck-1`**을 선택합니다.
2. 액션 목록에서 원하는 액션을 키 칸으로 **끌어다 놓습니다.**
3. **왼쪽 클릭:** 세부 설정 창(Property Inspector) 열기
4. **오른쪽 클릭 → Edit:** 키 이미지 · 텍스트 직접 변경 (이미지 왼쪽 클릭: 파일 선택 / 오른쪽 클릭: 기본값 복원)
5. **오른쪽 클릭 → Delete:** 액션 제거
6. `Multi Action`, `Toggle Action`, `Switch Profile`도 똑같이 배치할 수 있습니다.

### 3-4. 플러그인 설치와 프로필

- **스토어 설치(추천):** `Plugins` 탭의 플러그인 스토어에서 검색해 설치합니다.
- **파일 설치:** `Plugins` 탭 → `Install from file` → `.streamDeckPlugin` 선택 (호환성을 위해 스토어 버전 권장)
- **폴더처럼 쓰기:** 프로필 이름을 `방송/장면`처럼 짓고 `Switch Profile` 액션으로 오가면 폴더처럼 쓸 수 있습니다.
- **WebDeck 페이지와의 차이:** 프로필은 OpenDeck 버튼 배치 세트 전환이고, WebDeck 페이지는 폰에서 스와이프로 넘기는 여러 장(`bitgaram-webdeck-1`, `-2` …)입니다.
- **로그 위치:** Windows `%LOCALAPPDATA%\opendeck\logs\OpenDeck.log` (일부 버전 `%APPDATA%\opendeck\logs\`), macOS `~/Library/Logs/opendeck/`, Linux `~/.local/share/opendeck/logs/`
- **참고:** GIF 애니메이션 이미지는 첫 프레임만 표시됩니다.

---

## 4. WebDeck 플러그인 설치 · 삭제 · 업데이트

### 릴리즈(Releases)에서 어떤 파일을 받아야 하나요?

처음 오신 분은 아래 표에서 **내 환경에 맞는 파일 하나만** 고르시면 돼요!

| 파일 이름 | 추천 대상 | 설명 |
| --- | --- | --- |
| **[`BitgaramWebDeck-Setup-1.0.0.exe`](https://github.com/Bitgaram-vtuber/Bitgaram-Webdeck/releases/download/Bitgaram_Webdeck_Release/BitgaramWebDeck-Setup-1.0.0.exe)** | **Windows (강력 추천!)** | 더블클릭 한 번으로 `Node.js` · `adb` · `OpenDeck`까지 알아서 설치해 줘요. |
| **`com.bitgaram.webdeck.sdPlugin-1.0.0-win-x64.zip`** | Windows 오프라인 / 수동 설치 | 압축을 풀어 `%APPDATA%\opendeck\plugins\`에 넣는 버전이에요. |
| `com.bitgaram.webdeck.sdPlugin-1.0.0-darwin-*.zip` / `linux-*.zip` | macOS / Linux | 아래 방법 C 안내에 따라 넣어 주세요. *(실기기 최종 확인은 추후 진행)* |
| `Source code (zip / tar.gz)` | 개발자 / 코드 구경용 | GitHub가 자동으로 만드는 소스 코드예요. 일반 설치용은 아니에요! |

> **SmartScreen / Gatekeeper 경고가 뜨나요?** 개인 오픈소스라 비싼 코드 서명 인증서가 없어서 뜨는 흔한 안내예요. 바이러스가 아니며, 소스는 전부 공개(`0BSD`)되어 있으니 안심하셔도 됩니다!

### 방법 A — 설치 프로그램(`Setup.exe`) (Windows 추천)

1. **[`BitgaramWebDeck-Setup-1.0.0.exe` 바로 다운로드](https://github.com/Bitgaram-vtuber/Bitgaram-Webdeck/releases/download/Bitgaram_Webdeck_Release/BitgaramWebDeck-Setup-1.0.0.exe)** 후 실행합니다.
   - 코드 서명이 없어 SmartScreen 경고가 뜨면 `추가 정보` → `실행`을 눌러 주세요.
   - **OpenDeck이 실행 중이면** 파일이 잠겨 있어 설치할 수 없으니 트레이까지 완전히 종료하세요.
2. **[설치 시작]**을 누릅니다. (인터넷 연결 필요)
   - 최신 **Node.js LTS** (`runtime/win-x64/node.exe`, SHA-256 검증, 실패 시 `v24.24.0` 재시도)
   - 최신 **adb** (`runtime/adb/win-x64/platform-tools/`, 실패 시 USB 기능만 건너뜀)
   - **OpenDeck**이 없으면 최신 버전을 자동 설치 (실패 시 건너뜀)
3. 완료 화면에서 `OpenDeck 실행`을 누르면 **`Bitgaram WebDeck 제어`** 창이 자동으로 열립니다.

> 설치 위치는 `%APPDATA%\opendeck\plugins\com.bitgaram.webdeck.sdPlugin`이며, 관리자 권한과 바탕화면 바로가기 없이 Windows 설정 → 앱에 제거 항목이 등록됩니다. 모든 경로는 현재 사용자의 `%APPDATA%` · `%LOCALAPPDATA%` · `%TEMP%` 기준으로 자동 계산됩니다.

### 방법 B — 배포 zip 수동 설치 (오프라인 가능)

1. 배포 zip(예: `com.bitgaram.webdeck.sdPlugin-1.0.0-win-x64.zip`)을 내려받아 **압축을 풉니다.**
2. **OpenDeck을 트레이까지 완전히 종료**합니다.
3. 탐색기 주소창에 `%APPDATA%\opendeck\plugins`를 입력해 열고(없으면 폴더 생성), 압축을 푼 **`com.bitgaram.webdeck.sdPlugin` 폴더를 통째로** 넣습니다.
4. OpenDeck을 다시 실행해 **`Bitgaram WebDeck 제어`** 창이 열리면 성공입니다.

> **주의 — 폴더 두 겹 실수:** `com.bitgaram.webdeck.sdPlugin\com.bitgaram.webdeck.sdPlugin\`처럼 겹치면 OpenDeck이 인식하지 못합니다. 바로 안에 `WebDeck.exe`, `manifest.json`, `plugin.bundle.js`가 있어야 합니다.

### 방법 C — macOS / Linux 설치

| 항목 | Windows | macOS | Linux |
| --- | --- | --- | --- |
| 플러그인 위치 | `%APPDATA%\opendeck\plugins\` | `~/.config/opendeck/plugins/` | `~/.config/opendeck/plugins/` |
| 런처 | `WebDeck.exe` | `WebDeck.sh` | `WebDeck.sh` |
| 런타임 | `runtime/win-x64/` | `runtime/darwin-*/` | `runtime/linux-*/` |

- **macOS (처음 1회):** `xattr -dr com.apple.quarantine .` (또는 Finder에서 우클릭 → 열기)
- **Linux (처음 1회):** `chmod +x WebDeck.sh runtime/*/bin/node`

### 삭제 · 업데이트

- **삭제(Setup.exe):** OpenDeck 종료 → Windows 설정 → 앱 → **Bitgaram WebDeck** 제거 (설정 유지/삭제 선택 가능)
- **삭제(zip):** OpenDeck 종료 → 플러그인 폴더 삭제 (설정까지 지우려면 Windows `%APPDATA%\BitgaramWebDeck\`, macOS/Linux `~/.config/BitgaramWebDeck\` 삭제)
- **업데이트:** 새 `Setup.exe`를 실행하거나 새 zip을 덮어쓰면 **기존 페이지 배치와 덱 주소가 그대로 유지**됩니다.

### Windows 방화벽 (폰이 안 붙을 때)

관리자 권한 PowerShell에서 `TCP 3000` 인바운드를 허용하세요. (개인 네트워크 기준)

```powershell
New-NetFirewallRule -DisplayName "Bitgaram WebDeck (TCP 3000)" `
  -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow -Profile Private
```

- `netsh` 방식: `netsh advfirewall firewall add rule name="Bitgaram WebDeck (TCP 3000)" dir=in action=allow protocol=TCP localport=3000 profile=private`
- 규칙 삭제: `Remove-NetFirewallRule -DisplayName "Bitgaram WebDeck (TCP 3000)"`
- 포트 3000이 사용 중이면 `3002, 3003 …`으로 자동 대체되므로, 제어 화면에 뜬 실제 포트를 열어 주세요.

---

## 5. 3분 만에 시작하기

처음 한 번만 이 순서대로 따라 하면 됩니다.

1. **플러그인 설치** — Windows라면 **[`BitgaramWebDeck-Setup-1.0.0.exe` 바로 다운로드](https://github.com/Bitgaram-vtuber/Bitgaram-Webdeck/releases/download/Bitgaram_Webdeck_Release/BitgaramWebDeck-Setup-1.0.0.exe)**해서 실행하세요. *(수동/macOS/Linux는 [4장](#4-webdeck-플러그인-설치--삭제--업데이트) 참고)*
2. **OpenDeck 실행** — **`Bitgaram WebDeck 제어`** 창이 열립니다. 처음 배지는 **`꺼짐`**인 것이 정상입니다. (창이 안 열리면 브라우저 주소창에 `http://127.0.0.1:3001/` 직접 입력)
3. **폰 서버 켜기** — 제어 화면의 `폰 웹 덱 서버` 스위치를 **`켜짐`**으로 바꿉니다. 상태가 `켜짐 · 대기 중`으로 바뀌고 QR 코드와 8자리 코드가 나타납니다.
4. **폰으로 접속** — PC와 같은 Wi‑Fi에서 폰 카메라로 QR 코드를 찍으면 **버튼 15개(5열 × 3행)**가 보입니다. (아직 빈 회색 버튼이어도 정상!)
5. **OpenDeck에 버튼 배치** — OpenDeck에서 **`bitgaram-webdeck-1`** 장치를 고르고 원하는 액션을 칸으로 끌어다 놓으면 폰 화면에 실시간으로 뜹니다.
6. **(선택) 홈 화면에 추가** — 폰 브라우저 메뉴의 "홈 화면에 추가"로 앱처럼 전체 화면으로 쓸 수 있습니다.

> **다음부터는:** OpenDeck 실행 → `폰 웹 덱 서버` 켜기 → QR 스캔(또는 기존 주소 열기)만 하면 출근 완료! 쿠키가 남아 있으면 코드 없이 바로 열립니다.
>
> **잠깐, 막히셨나요? 당황하지 마세요!**
> - **OpenDeck에 장치가 안 보임** → 폰 서버 스위치가 `켜짐`인지 먼저 확인하세요. (가끔 스위치만 안 켜져 있어요!)
> - **폰이 접속 안 됨** → 같은 Wi‑Fi인지 확인하고 [10장 문제 해결](#10-문제-해결)을 순서대로 체크하세요.

### Android 전용 따라 하기

Android 폰이나 태블릿은 **`Bitgaram WebDeck`의 모든 기능(전체 화면 버튼 · 진동 · USB 유선 연결)**을 100% 쓸 수 있어요!

1. **같은 Wi‑Fi에 연결하기** — PC와 같은 공유기 Wi‑Fi에 연결합니다. *(Wi‑Fi 없이 쓰고 싶다면 [9장 USB 케이블로 접속하기](#9-usb-케이블로-접속하기-android)로 바로 가세요!)*
2. **Chrome으로 덱 열기** — 기본 카메라 앱으로 PC 제어 화면의 QR 코드를 찍고 **Chrome**(또는 삼성 인터넷)으로 엽니다.
3. **한 번에 전체 화면 켜기** — 덱 위쪽 띠에 있는 **`⛶` 전체 화면 버튼**을 누르면 주소창과 아래 조절 바까지 한 번에 깔끔하게 숨겨집니다! *(원하면 Chrome 메뉴 `⋮` → **`홈 화면에 추가`**로 바탕 화면 아이콘을 만들어 둬도 편해요.)*
4. **버튼 진동 손맛 확인** — 무음 · 방해 금지 모드가 꺼져 있으면 버튼을 누를 때마다 짧은 진동 피드백이 톡! 옵니다.
5. **(선택) 방송 중 화면 안 꺼지게 하기** — USB 케이블을 꽂아 쓸 때는 PC 제어 창에서 **`화면 항상 켜기`** 버튼만 누르면 끝! 무선으로 쓸 때는 `설정` → `디스플레이` → `화면 자동 꺼짐 시간`을 잠시 늘려 두세요.

---

### iPhone / iPad (iOS) 전용 따라 하기

아이폰이나 아이패드도 **별도 앱 설치나 우회툴 없이** 깔끔하게 쓸 수 있어요! 아래 순서대로만 따라 하시면 됩니다.

1. **같은 Wi‑Fi에 연결하기** — PC와 같은 공유기 Wi‑Fi에 iPhone / iPad를 연결합니다. *(게스트 Wi‑Fi나 핫스팟 분리가 켜져 있으면 안 붙어요.)*
2. **Safari로 덱 열기** — 기본 **카메라 앱**으로 PC 제어 화면의 QR 코드를 찍고 **`Safari에서 열기`**를 누릅니다. *(다른 브라우저 말고 **Safari**로 열어야 전체 화면으로 추가할 수 있어요!)*
3. **주소창 없는 전체 화면으로 만들기**
   - Safari 아래쪽 가운데 **`공유(□↑)`** 버튼을 누릅니다. *(iPad는 위쪽 주소창 옆에 있어요.)*
   - 메뉴를 살짝 내려 **`홈 화면에 추가`**를 누릅니다.
   - 이름은 편한 대로 적고(예: `웹덱`) 오른쪽 위 **`추가`**를 누릅니다.
4. **홈 화면 아이콘으로 실행하기** — 바탕 화면에 생긴 **`웹덱`** 아이콘을 눌러 열면 주소창 없는 깔끔한 앱처럼 열립니다!
5. **(추천) 방송 중 화면 안 꺼지게 하기** — `설정` → `디스플레이 및 밝기` → `자동 잠금`을 잠시 **`안 함`**으로 두면 방송 중에 화면이 안 잠겨요. *(방송 끝나면 배터리·번인 보호를 위해 다시 되돌려 두세요!)*

> **왜 진동 · USB 직결이 안 되나요?**
> iOS는 Safari · Chrome · Edge 등 **모든 브라우저가 같은 애플 `WebKit` 엔진**을 쓰기 때문에 `navigator.vibrate()` 진동 API와 Android식 USB 직결을 지원하지 않습니다. *(브라우저를 바꿔도 똑같아요!)*
>
> **안드로이드 말고 iPhone 진동은 앞으로 되나요?** (`v1.1` 예정 · 현재 `v1.0.0` 미포함)
> 우회툴 없이 **순수 HTML 표준 `<input type="checkbox" switch>` + 투명 `<label>` 오버레이**로 iPhone(`iOS 17.4+`, `iOS 26.5+` 포함)에서도 버튼을 직접 탭할 때 가벼운 시스템 햅틱(‘톡!’ 1회)이 울리도록 추가할 계획입니다. *(세기·패턴 조절 불가, `iPhone 7+` · 시스템 햅틱 ON 기준, `iPad` 제외)*

---

## 6. 폰으로 접속하는 4가지 방법

| 방법 | 사용법 |
| --- | --- |
| **① QR 스캔 (추천)** | 같은 Wi‑Fi에서 제어 화면의 QR을 카메라로 찍기 |
| **② 주소 + 코드 입력** | `http://<PC IP>:3000/` 접속 → 8자리 코드 입력 (대소문자 · 공백 · 하이픈 무관) |
| **③ 주소에 코드 포함** | `http://<PC IP>:3000/<코드>` 또는 `http://<PC IP>:3000/d/<코드>` |
| **④ USB 케이블 (Android)** | Wi‑Fi 없이 연결 → [9장](#9-usb-케이블로-접속하기-android) 참고 |

> **보안:** 주소를 알아도 코드나 유효한 세션 없이는 들어올 수 없습니다. 코드가 노출됐다면 제어 화면에서 `새 주소 만들기`를 눌러 기존 기기를 모두 끊으세요.

---

## 7. 폰 화면 완전 정복

처음 열어 보면 이런 화면이 떠요. 딱 필요한 버튼만 모아 놔서 금방 손에 익습니다!

```text
┌─────────────────────────────────┐
│ ● 연결됨   ▦ 페이지 1   ⛶   종료 │  ← 위쪽 띠 (상태·집중·종료)
├─────────────────────────────────┤
│   ┌────┐ ┌────┐ ┌────┐          │
│   │ 키 │ │ 키 │ │ 키 │   ...     │  ← 버튼 판 (여길 눌러서 실행!)
│   └────┘ └────┘ └────┘          │
├─────────────────────────────────┤
│ [페이지들] ✎ ▦ ＋              │  ← 아래쪽 조절 바 (편집·크기·추가)
└─────────────────────────────────┘
```

### 자주 쓰는 기능, 한눈에 보기

| 무엇을 하고 싶나요? | 이렇게 하면 돼요! | 알아 두면 좋은 점 |
| --- | --- | --- |
| **칸 수 바꾸기 (`▦`)** | `1×1` ~ `8×8` 사이로 행·열 조절 | OpenDeck 가상 장치가 새 크기로 다시 등록돼요. *(칸을 줄여서 잘린 키 내용·이름은 복구 안 되니 주의!)* |
| **버튼 크게/작게** | `50%` ~ `200%` (10% 단위) 조절 | 모든 페이지에 같이 적용되고, 보이는 크기만 바뀌어요. |
| **페이지 옮기기** | 아래 칩 탭 / 화면 좌우로 쓱 스와이프 | 칩을 길게 누르면 `열기 · 이름 · 복제 · 삭제`, 좌우로 끌면 순서 변경! |
| **새 페이지 추가 (`＋`)** | 버튼이 모자랄 때 `＋` 탭 | 마지막 1개 남은 페이지는 실수로 못 지우게 막아 뒀어요. |
| **버튼만 넓게 보기 (`⛶`)** | 집중 모드 켜기 | 아래 조절 바가 숨겨져서 방송 중에 실수로 누를 일이 없어요! *(편집 모드 켜면 자동 해제)* |
| **종료하기 (`종료`)** | 원하는 쪽을 고르기 | `폰 연결만 끊기`(이 폰만 중단) / `PC 서버 끄기`(확인 후 포트 3000 · 3001 및 WebDeck 전체 종료) |

### 편집 모드 (`✎`) — 주황색 띠가 켜져 있을 때

편집 모드를 켜면 버튼을 눌러도 **실제 방송 동작이 실행되지 않고**, 안심하고 정리만 할 수 있어요.

| 고른 개수 | 할 수 있는 일 |
| --- | --- |
| **키 1개 선택** | 이름 붙이기·바꾸기 *(최대 24글자, 폰 화면에 보이는 라벨만 바뀌어요)* |
| **키 2개 선택** | `위치 바꾸기` *(폰에서 보이는 자리와 OpenDeck 키 위치가 같이 맞바뀌어요)* |
| **아무것도 안 고름** | `페이지 이름`, `페이지 삭제`, `초기화` *(단일 페이지 3×5 · 100%로 복구)* |

> **연결도 알아서 튼튼하게 챙겨 줘요:** 서버가 5초마다 확인(연속 3번 무응답 시 정리)하고, 폰은 8초 신호 / 22초 타임아웃으로 끊김을 눈치채서 최대 10초 간격으로 알아서 다시 붙습니다. 폰 하나당 초당 240건이 넘는 과도한 입력은 가볍게 걸러 줘요.

---

## 8. PC 제어 화면 (웹덱 앱)

OpenDeck을 켜면 같이 열리는 **리모컨 같은 전용 창**이에요 (`http://127.0.0.1:3001/`).
창을 닫아도 서버는 뒤에서 조용히 계속 돌아가고, OpenDeck의 `WebDeck 서버 제어` 액션 속성 검사기(PI)에서도 언제든 다시 열 수 있어요.

| 화면 구역 | 여기서 할 수 있는 일 |
| --- | --- |
| **폰 웹 덱 서버** | 스위치 ON/OFF, 한눈에 보는 상태(`서버 · 폰 접속 · OpenDeck`), `서버 종료` 버튼 |
| **폰에서 접속** | QR 코드 띄우기 · 주소 복사 *(네트워크 어댑터가 여러 개면 후보 주소도 같이 보여 줘요)* |
| **덱 주소** | 8자리 코드 확인, 전체 링크 복사, `새 주소 만들기`(기존 기기 일괄 끊기), 연결된 기기 목록(하나씩 해제) |
| **USB 케이블로 접속** | 연결 상태 · 주소 확인, `폰에서 열기`, `화면 항상 켜기`, `USB 다시 확인` |

> **깔끔한 마무리:** `서버 종료`를 누르거나 OpenDeck을 끄면 포트 `3000 · 3001`, 백그라운드 프로세스, 제어 창까지 한꺼번에 깔끔하게 정리됩니다.

---

## 9. USB 케이블로 접속하기 (Android)

### 방법 A — USB 디버깅 (자동 열림)
1. Android **개발자 옵션 → USB 디버깅** 켜기
2. 데이터 전송용 케이블로 PC에 연결 후 디버깅 허용
3. 서버가 켜져 있으면 덱이 자동으로 열립니다. (안 열리면 `폰에서 열기` 클릭 또는 `http://localhost:3000/d/<코드>`)

### 방법 B — USB 테더링 (개발자 옵션 없이)
1. Android 설정에서 **USB 테더링** 켜기
2. 제어 화면의 **USB 케이블로 접속** 칸 주소(예: `http://192.168.42.x:3000`)를 폰 브라우저에서 열기

> **알아 두세요:** adb는 플러그인에 내장되어 있습니다. 충전 전용 케이블은 불가하며, **iPhone은 iOS 제약으로 USB 포워딩이 지원되지 않아 Wi‑Fi를 사용**해야 합니다.

---

## 10. 문제 해결

### 먼저 확인할 3가지
1. **플러그인 로그:** `%LOCALAPPDATA%\opendeck\logs\plugins\com.bitgaram.webdeck.sdPlugin.log`
   - 첫 줄에 `[webdeck] launcher: entry=plugin.bundle.js runtime=...`가 보이면 정상입니다.
   - `0바이트`면 `%APPDATA%\BitgaramWebDeck\launcher.log`에서 런처 실패 원인을 확인하세요.
2. **OpenDeck 실행 여부:** OpenDeck이 꺼지면 WebDeck도 함께 종료됩니다.
3. **최신 버전 여부:** `manifest.json`의 `Version`을 확인하세요.

### 증상별 체크

| 증상 | 해결 방법 |
| --- | --- |
| `"Node.js version 20.0.0 or higher is required"` | `manifest.json`의 `CodePathWin/Mac/Lin`이 `WebDeck.exe`/`WebDeck.sh`여야 합니다. 재설치하세요. |
| 소스 수정이 반영 안 됨 | `plugin.bundle.js`가 우선 실행됩니다. `npm run build`를 실행하거나 번들을 삭제하세요. |
| 두 번째 인스턴스가 안 뜸 | 정상입니다. 중복 등록 방지용 `instance.lock`으로 스스로 종료합니다. |
| 폰이 접속되지 않음 | ① 같은 Wi‑Fi(LTE/5G X) ② Windows 네트워크 **"개인"** ③ 방화벽 `TCP 3000` 허용 ④ 서버 `켜짐` ⑤ 어댑터별 다른 후보 주소 시도 ⑥ 변경된 포트(`3002` 등) 확인 ⑦ USB 접속 |
| OpenDeck에 장치가 안 보임 | 서버를 켜야 가상 장치가 등록됩니다. 켜도 안 보이면 OpenDeck을 재시작하세요. |
| 제어 화면 `연결 대기 중` | OpenDeck이 실행 중인지 확인하고 재시작하세요. |
| macOS 실행 차단 | `xattr -dr com.apple.quarantine .` 또는 Finder 우클릭 → 열기 |
| Linux 실행 권한 오류 | `chmod +x WebDeck.sh runtime/*/bin/node` (`linux-armhf` 등 공식 바이너리 미제공 환경은 PATH의 `node`로 폴백) |

### 상세 로그 · 설정 초기화

- 상세 로그: `[Environment]::SetEnvironmentVariable("WEBDECK_DEBUG", "1", "User")`
- 설정 초기화: OpenDeck 종료 → `%APPDATA%\BitgaramWebDeck\layout.json` 삭제 → OpenDeck 재시작

### 자주 묻는 질문 (FAQ)

- **Q. OpenDeck을 켰는데 서버가 꺼져 있어요.** → 정상입니다. 매번 `켜짐` 스위치를 눌러 주세요.
- **Q. 덱 주소 코드를 잊었거나 바꾸고 싶어요.** → 제어 화면의 **덱 주소** 칸에서 확인하고 `새 주소 만들기`로 즉시 교체하세요.
- **Q. 진동이 안 울려요.** → 일반 키 입력 시에만 울립니다. 하단 진동 버튼을 확인하세요. (iOS Safari 등 일부 브라우저는 웹 진동 미지원)
- **Q. Windows "알 수 없는 게시자" 경고가 떠요.** → 코드 서명이 없어서 생기는 정상 경고입니다. `추가 정보` → `실행`을 눌러 주세요.
- **Q. 안드로이드 전용 앱(APK)이 있나요?** → 아직 없으며 브라우저의 "홈 화면에 추가"로 앱처럼 쓸 수 있습니다.

---

## 11. 환경 변수 전체 목록

| 변수 | 기본값 | 설명 |
| --- | --- | --- |
| `WEBDECK_PORT` | `3000` | 폰 접속 포트 (사용 중이면 `3002, 3003 …` 자동 대체) |
| `WEBDECK_CONTROL_PORT` | `3001` | 제어 화면 포트 (`3002–3010` 자동 대체) |
| `WEBDECK_CONFIG_FILE` | `%APPDATA%\BitgaramWebDeck\layout.json` | 저장 파일 경로 (빈 값 · `0` · `none` · `off` · `false`면 저장 안 함) |
| `WEBDECK_DEBUG` | (없음) | `1`이면 상세 로그 출력 |
| `WEBDECK_OPEN_CONTROL` | (켜짐) | `0`이면 OpenDeck 시작 시 제어 전용 창 자동 열기 비활성화 |
| `WEBDECK_BROWSER_EXE` | (없음) | 제어 전용 창을 열 브라우저 실행 파일 경로 직접 지정 |
| `WEBDECK_NODE` | (없음) | 런처가 사용할 Node.js 경로 강제 지정 (개발용) |

---

## 12. 폴더 구성과 배포본

| 경로 | 역할 | 사용자 영향 |
| --- | --- | --- |
| `WebDeck.exe` / `WebDeck.sh` | Windows · macOS/Linux 런처 (OpenDeck이 실행) | 없음 |
| `runtime/` | 동봉된 Node.js 실행 파일 + 라이선스 | 없음 |
| `runtime/adb/` | 동봉된 Android platform-tools (adb) | 없음 |
| `plugin.bundle.js` | 플러그인 본체 (번들 결과물) | 없음 |
| `manifest.json` | OpenDeck이 읽는 설정 | 없음 |
| `web/` | 폰 덱 화면 (`index.html` + 아이콘) | 없음 |
| `pi/` | PC 제어 화면 (`index.html`) | 없음 |
| `icons/` | 플러그인 아이콘 | 없음 |
| `plugin.js`, `lib/` | 개발용 소스 (`opendeck.js`, `phone.js`, `platform.js`, `usb.js`, `deck-auth.js`, `control-window.js`) | 개발자만 |
| `launcher/` | 런처 C# 소스 (`WebDeckLauncher.cs`) | 개발자만 |
| `installer/` | 설치 프로그램 소스 (`ui/` C# .NET Framework + WebView2, `wwwroot/` HTML/CSS/JS, `assets/` Pretendard 폰트 · 아이콘) | 개발자만 |
| `scripts/`, `build.js` | 빌드 · 검증 · 배포 스크립트 (`make-installer.js`, `make-dist.js`, `check.js`, `fetch-runtime.js`, `fetch-adb.js`) | 개발자만 |
| `README.md` | 전체 안내 문서 | 필요할 때 |

> **저장소 포함 / 제외:** GitHub에는 소스 · 문서 · 아이콘 · UI 자산 · `package-lock.json`만 올라갑니다. 빌드 결과물(`WebDeck.exe`, `plugin.bundle.js`, `node_modules/`, `runtime/`, `dist/`, `.build-cache/`, `installer/ui/bin·obj·ui.zip`, `launcher/obj`)은 `.gitignore`로 제외됩니다.

### 배포본 구성 (`npm run dist`)

```text
WebDeck.exe (또는 WebDeck.sh)     plugin.bundle.js
manifest.json                     package.json
runtime/<플랫폼>/ (node + LICENSE) runtime/adb/...
web/ (index.html + 아이콘 3개)    pi/index.html
icons/ (4개)                      README.md
LICENSE                           THIRD-PARTY-NOTICES.txt
```

- **제외:** `plugin.js`, `lib/`, `node_modules/`, `scripts/`, `build.js`, `launcher/`, `installer/`
- **온라인 설치 프로그램:** `npm run installer` → `dist/installer/BitgaramWebDeck-Setup-<버전>.exe` (약 `2.8MB`, WebView2 단일 exe, 인터넷 연결 필요)
- **플랫폼 분리 이유:** Node.js 런타임 하나가 약 `90MB`(Windows 기준)라 5개 플랫폼 합산 시 `400MB`를 넘습니다. 기본 `npm run dist`는 현재 OS용만, 전체는 `npm run dist:all`을 사용합니다.

---

## 13. 개발자 빌드와 구조

### 준비물

| 도구 | 필수 여부 | 용도 |
| --- | --- | --- |
| Node.js 20+ | **필수** | 소스 실행 · 빌드 스크립트 |
| npm | **필수** | `ws`, `esbuild`, WebView2 SDK · Costura.Fody 패키지 |
| .NET SDK 6.0+ | 빌드 시 필수 | `WebDeck.exe` · `Setup.exe` 컴파일 (타 OS에서도 `dotnet build` 가능) |
| `csc.exe` (.NET Framework 4.x) | 선택 | `dotnet` 없는 Windows 폴백 컴파일 |

### 처음 받아서 빌드하기

```bash
git clone <저장소 주소> com.bitgaram.webdeck.sdPlugin
cd com.bitgaram.webdeck.sdPlugin
npm install            # ws, esbuild, WebView2 SDK · Costura.Fody
npm run fetch-runtime  # 5개 플랫폼 Node.js (SHA-256 검증, 약 180MB)
npm run fetch-adb      # 5개 플랫폼 Android platform-tools
npm run build          # plugin.bundle.js + WebDeck.exe 생성
npm run check          # 배포 준비 점검 (56개 항목)
npm run release        # dist 배포본 + Windows 설치 프로그램 일괄 생성
```

### 주요 npm 명령

| 명령 | 하는 일 |
| --- | --- |
| `npm start` | 번들 없이 소스(`plugin.js`)를 바로 실행 |
| `npm run fetch-runtime` | 5개 플랫폼 공식 Node.js를 `runtime/`에 배치 (SHA-256 검증) |
| `node scripts/fetch-runtime.js v24.24.0 linux-x64` | 특정 플랫폼 런타임만 다시 받기 |
| `npm run fetch-adb` | 최신 Android platform-tools를 `runtime/adb/<플랫폼>/platform-tools/`에 배치 |
| `npm run build` | 번들 생성 + 런처(`WebDeck.exe`) 컴파일 |
| `npm run build:js` | 번들만 생성 (`npm run build -- --skip-native`와 동일) |
| `npm run check` | 배포 준비 점검 (56개 항목) |
| `npm run dist` | 현재 OS용 배포본을 `dist/<platform>/`에 조립 |
| `npm run dist:all` | 전 플랫폼 배포본을 한 폴더로 조립 |
| `npm run installer` | Windows용 WebView2 설치 프로그램 생성 (타 OS는 건너뜀) |
| `npm run release` | `build` → `check` → `dist` → `installer` 일괄 실행 |

> **주의:** 소스를 고친 뒤에는 반드시 **`npm run build`**를 실행하세요. 런처는 `plugin.bundle.js`가 있으면 그것을 먼저 실행합니다.

<details>
<summary>설치 프로그램 · 런처 · 아키텍처 상세 (개발자 참고)</summary>

#### 설치 프로그램 (`installer/ui/`)
- `WebDeckSetup.csproj`: .NET Framework 4.8 WinForms + **WebView2** + `Costura.Fody` 단일 exe (약 2.7~2.8MB)
- `wwwroot/`: 외부 JS 라이브러리 없는 HTML/CSS/JS + `PretendardVariable.woff2` (`SIL OFL 1.1`)
- `Engine.cs`: Node.js LTS(`nodejs.org/dist`, SHA-256 검증, 실패 시 `v24.24.0`), adb(`dl.google.com`), OpenDeck(`api.github.com/repos/nekename/OpenDeck/releases/latest`) 자동 다운로드 및 `payload.zip` 압축 해제, HKCU 제거 항목 등록
- `HostForm.cs`: 프레임 없는 Windows 11 창 + WebView2 메시지 브리지 (`WEBDECK_SETUP_DEBUG_PORT`로 CDP 디버깅 가능)
- 무인 테스트: `BitgaramWebDeck-Setup-1.0.0.exe --silent --dir="<임시 폴더>" --log="<로그>" --skip-opendeck --no-register` (옵션: `--silent`, `--uninstall`, `--remove-settings`, `--skip-opendeck`, `--skip-launch`, `--no-register`, `--dir=`, `--log=`)

#### 런처 (`WebDeck.exe` / `WebDeck.sh`)
- `OpenDeck → WebDeck.exe → runtime\win-x64\node.exe → plugin.bundle.js`
- `CodePathWin: "WebDeck.exe"`로 두어 OpenDeck의 시스템 `node` 탐색 및 버전 검사를 우회
- Windows `Job Object (KILL_ON_JOB_CLOSE)`로 고아 프로세스 방지, `-info` JSON 인자 원문 그대로 전달
- stdout/stderr 파이프 펌프로 0바이트 로그 버그 방지 (NUL 감지 시 `launcher.log` 폴백)
- 종료 코드: `0` 정상, `3` 런타임 미발견 (`net48` 타깃, 외부 라이브러리 없음)

#### 전체 구조 & 모듈 역할

```text
OpenDeck → WebDeck.exe(Job Object) → node.exe(동봉 런타임)
  → plugin.bundle.js (lib/opendeck.js ↕ plugin.js ↕ lib/phone.js)
  ↕ HTTP + WebSocket (3000) ↔ 스마트폰
```

| 파일 | 역할 |
| --- | --- |
| `lib/opendeck.js` | OpenDeck 프로토콜 전담 어댑터 (`deregisterDevice` + `unregisterDevice` 포함) |
| `plugin.js` | 페이지 · 슬롯 · 레이아웃 단일 소유 코어 |
| `lib/phone.js` | HTTP · WebSocket · 폰 인증 게이트 |
| `lib/platform.js` | 로그, 인자 파싱, LAN IP, QR |
| `lib/usb.js` | adb reverse, USB 테더링 감지, 화면 유지 |
| `lib/deck-auth.js` | 8자리 코드, HttpOnly 세션 쿠키, 회전 |
| `lib/control-window.js` | 제어 전용 창 열기/닫기, 브라우저 탐색 |
| `launcher/WebDeckLauncher.cs` | 동봉 Node 실행, 인자 전달, 자식 수명 묶기 |

#### 성능 · 종료 · 저장 · 보안 기준값
- **슬롯 배치 전송:** 필드 diff + `setImmediate` 배치(최대 64개) → `65,594B → 431B`
- **정적 자산:** 인메모리 캐시 + brotli 사전 압축 + ETag → `119,653B → 25,984B (-78%)`
- **유휴 / 시작:** CPU `0%`, RSS `52.9MB`, 콜드 스타트 런처 경유 `241ms` (번들 직접 `183ms`, 소스 `255ms`)
- **종료 안전장치:** `shutting-down {scope}` 전송 후 `60–80ms` 뒤 종료 + `process.on('exit')`로 제어 창 정리
- **저장 위치:** `%APPDATA%\BitgaramWebDeck\` (`layout.json` version 2 원자적 저장, `deck.json`, `instance.lock`, `launcher.log`), `%LOCALAPPDATA%\BitgaramWebDeck\` (`control-window.json`, `control-profile`)
- **보안:** 제어 API는 루프백/Tauri PI만 허용, 폰 서버는 지정 경로만 노출, 8자리 코드 + HttpOnly 세션 쿠키, 초당 240건 초과 무시, HTTP 헤더 20초 / 요청 30초 타임아웃, PATH 수정 없음

</details>

---

## 14. 라이선스 · 오픈소스 감사 인사

### 이 플러그인 — `0BSD` (Zero-Clause BSD)

이 플러그인의 소스는 **[0BSD 라이선스](./LICENSE)**를 따릅니다. 눈치 보실 필요 전혀 없어요 — **마음껏 쓰셔도 됩니다!**

- **뭐든 다 괜찮아요:** 개인 · 상업 프로젝트 사용, 코드 뜯어보기, 내 입맛대로 개조, 재배포, 다른 라이선스 프로젝트에 통째로 넣기까지 전부 자유입니다!
- **참여도 대환영이에요:** 버그 제보, *“이거 좀 더 편하게 바꿀 수 있을 것 같아요!”* 같은 아이디어, PR(코드 기여) 전부 크게 환영합니다. 서툰 질문도 전혀 괜찮으니까 언제든 Issue로 편하게 말 걸어 주세요!
- **부탁드리는 것:** 법적 의무는 `0%`예요. 출처를 안 남기셔도 괜찮지만, 혹시 도움이 되셨다면 별(★) 하나나 감사 인사 한 줄 남겨 주시면 정말 큰 힘이 됩니다.
- **보증 안내:** 소프트웨어는 "있는 그대로(AS IS)" 제공되며 아무 보증이 없습니다. (영문 `LICENSE` 원문이 정본)

> **재배포 시 함께 동봉할 파일:** `LICENSE`, `THIRD-PARTY-NOTICES.txt`, `runtime/<플랫폼>/LICENSE` (`npm run dist` 결과물에는 모두 포함)
>
> **주의:** 배포본에는 코드 서명이 없어 SmartScreen / Gatekeeper 경고가 뜰 수 있습니다. `node.exe`를 수정하거나 원본과 다른 버전을 같은 이름으로 배포하지 말고, 포크라면 변경 사실을 명확히 표시해 주세요.

### 동봉 · 빌드 · 연동 오픈소스

전체 고지는 [THIRD-PARTY-NOTICES.txt](./THIRD-PARTY-NOTICES.txt)에서 확인할 수 있습니다.

| 분류 | 구성 요소 | 라이선스 | 출처 |
| --- | --- | --- | --- |
| **동봉** | Node.js (v24.24.0) | MIT | [nodejs.org](https://nodejs.org) |
| **동봉** | ws (8.23.4) | MIT | [websockets/ws](https://github.com/websockets/ws) |
| **동봉** | Android platform-tools (adb) | Apache-2.0 | [Android Open Source Project](https://developer.android.com/tools/releases/platform-tools) |
| **동봉** | Microsoft Edge WebView2 SDK | Microsoft License | Microsoft |
| **동봉** | Pretendard Variable (1.3.9) | SIL OFL 1.1 | [orioncactus/pretendard](https://github.com/orioncactus/pretendard) |
| **빌드 전용** | esbuild (0.28.2), Costura.Fody / Fody | MIT | [esbuild.github.io](https://esbuild.github.io) |
| **연동(별도)** | OpenDeck | GPL-3.0 | [nekename/OpenDeck](https://github.com/nekename/OpenDeck) |
| **규격** | Stream Deck SDK v2 | — | [Elgato](https://developer.elgato.com) |

> `Stream Deck`은 Elgato Systems의 상표입니다. 본 프로젝트는 Elgato 및 OpenDeck과 공식적으로 제휴된 프로젝트가 아닙니다.

### 감사 인사 & 만든 사람 소개

Node.js, ws, Android platform-tools, esbuild, Pretendard, WebView2 SDK, Costura.Fody/Fody, OpenDeck, 그리고 Stream Deck SDK 생태계를 만들어 주신 모든 개발자와 기여자분들께 진심으로 감사드립니다. 좋은 오픈소스와 도구를 공개해 주신 덕분에 이 프로젝트가 나올 수 있었습니다. 버그 제보나 아이디어를 보내 주시는 분, 실제로 써 주시는 모든 분들께도 정말 감사합니다.

#### 만든 사람 — 버튜버 **빛가람**

안녕하세요! 실제로 방송을 진행하고 있는 **버튜버 스트리머 빛가람**입니다.

저는 어떤 사람이냐면요 —
- **편안하고 진솔한 방송을 좋아하는 스트리머:** 거창한 걸 꾸미기보다 부담 없이 들러 쉬어 갈 수 있는 분위기를 좋아합니다.
- **궁금한 게 많고, 없으면 직접 만들어 버리는 사람:** 방송하다가 *“이거 왜 이렇게 비싸지?”*, *“이건 좀 불편한데?”* 싶은 게 보이면 결국 직접 깎아서 해결하는 편이에요.
- **혼자만 쓰기 아까우면 나누는 사람:** 처음 방송을 시작하거나 장비 비용이 부담되는 분들도 저처럼 편하게 써 보셨으면 해서, 이렇게 오픈소스로 정리해 공개하고 있습니다.
- **완벽하진 않아도 솔직한 사람:** 본업이 방송이라 업데이트 반영이 가끔 늦어질 수도 있고, 다이얼 · 전용 앱 같은 큰 기능은 정말 못 만들 수도 있습니다. 그래도 *안 되는 건 안 된다*고 솔직하게 말하고, 할 수 있는 만큼은 진심으로 챙겨 보려 합니다.

버그, 설치 오류, *"이런 기능이 있으면 더 좋겠어요"* 같은 의견은 언제든 저장소 **Issue**에 부담 없이 남겨 주세요. 확인되는 대로 꼼꼼히 살펴보겠습니다.

이 도구가 여러분의 방송 준비와 작업 시간을 조금이라도 줄여 주고, **더 재미있게 만들고 소통하는 일**에 집중하는 데 보탬이 된다면 정말 기쁘겠습니다!

### 코드 서명 정책 (`Code signing policy`) — 좋은 소식도 곧 준비 중이에요!

> **현재 상태:** `v1.0.0` 배포본은 아직 **미서명(unsigned)** 상태라 설치 시 SmartScreen 경고가 뜰 수 있습니다.

**좋은 소식 하나!** 나중에 더 안심하고 편하게 설치하실 수 있도록, 오픈소스 전용 무료 코드 서명 프로그램인 **[SignPath Foundation](https://signpath.org/)**에 **추후 심사를 신청할 계획**입니다. *(현재는 신청 전 / 준비 단계이며, 승인 시점에 이 문구와 릴리즈를 업데이트할 예정이에요.)*

- **무엇이 좋아지나요?** 승인되면 설치 파일이 오픈소스 저장소에서 자동으로 빌드됐다는 사실이 검증되어, Windows SmartScreen의 *"알 수 없는 게시자"* 경고를 줄이는 데 도움이 됩니다.
- **어떻게 진행하나요?**
  1. GitHub 계정에 **2단계 인증(MFA)** 유지 및 **`0BSD`**(OSI 승인) 라이선스 투명 공개
  2. **GitHub Actions** 같은 자동화 빌드로 소스 코드에서 그대로 재현 가능한 빌드 환경 구축
  3. 릴리즈 기록과 실제 사용자·평판이 조금 쌓이면 **SignPath Foundation**에 정식 심사 신청
- **역할 안내 (Committer / Reviewer / Approver):** `Bitgaram-vtuber` (단독 관리 · 모든 릴리즈 및 서명 요청 수동 승인)
- **개인정보 정책:** 이 프로그램은 사용자가 직접 요청하거나 설정한 경우를 제외하고 어떤 개인정보도 외부 네트워크로 전송하지 않습니다.

### 검증 범위

- **Windows:** 실제 설치 · 실행 · 폰 연결 · 제어 창 · USB 연결까지 검증 완료
- **macOS / Linux:** 구조 지원 및 스크립트 · 바이너리 검증 완료 (실제 기기 최종 확인은 추후 진행)

# 8way-pixel-effects

[English](README.md) | **한국어**

**탑다운·쿼터뷰 게임용 8방향 도트 이펙트.** 말로 요청하면 스프라이트 시트를 만드는 에이전트 스킬입니다. Claude Code와 OpenAI Codex에서 씁니다.

[![스킬에 든 도트 이펙트 서른두 개가 한꺼번에 재생되는 모습](docs/assets/wall.gif)](https://zaffre001.github.io/8way-pixel-effects/ko/gallery/)

**[이펙트 256개 전부 보기](https://zaffre001.github.io/8way-pixel-effects/ko/gallery/)**: 여덟 방향으로 재생해 보고 시트를 내려받을 수 있습니다.

## 설치

에이전트에게 이 문장을 그대로 보내세요.

```text
https://zaffre001.github.io/8way-pixel-effects/ 이 스킬 설치해줘
```

에이전트가 안내를 읽고 설치합니다. 동작 확인 전에 실행해도 되는지 물을 수 있습니다. 직접 하려면:

```bash
git clone https://github.com/zaffre001/8way-pixel-effects.git
cd 8way-pixel-effects
./install.sh --claude     # Codex 는 --codex
```

`install.sh`는 링크를 걸어 두므로 `git pull`로 갱신됩니다. 복사하려면 `--copy`, 지우려면 `--uninstall`을 붙입니다.

**필요한 것:** Node.js 22 이상, Chrome 또는 Edge. npm 설치는 없습니다.

## 사용법

스킬 이름을 말하지 않아도 됩니다.

```text
망치로 땅을 내려치면 앞으로 땅이 갈라지며 바위가 솟는 도트 이펙트를 만들어줘.
초록색 독 투사체를 64×64 칸으로, 끊김 없이 반복되게.
캐릭터를 한 바퀴 감싸는 바람 베기. 캐릭터 키는 32도트야.
```

## 만드는 방식

![왼쪽은 3D 원본, 오른쪽은 구운 도트](docs/assets/before_after.gif)

도트를 직접 찍지 않습니다. 에이전트가 Three.js로 3D 이펙트를 만들고, 굽기 도구가 여덟 방향으로 렌더해 도트로 바꿉니다. 그래서 방향마다 원근과 움직임이 맞습니다.

![여덟 방향으로 뻗는 번개](docs/assets/directions.gif)

## 결과물

| 파일 | 내용 |
|---|---|
| `sheets/이름.png` | 스프라이트 시트. 가로는 프레임, 세로는 방향(위에서부터 S, SE, E, NE, N, NW, W, SW). 가로세로 모두 2의 거듭제곱 |
| `sheets/이름.json` | 칸 크기, 프레임 수, 속도, 방향별 기준점(`pivot`) |
| `sheets/이름_front.png`, `_back.png` | 캐릭터를 감싸는 이펙트만. 캐릭터 앞과 뒤에 나눠 그립니다 |
| `review/이름.png` | 확대한 확인용 그림 |
| `preview.html` | 움직이는 미리보기 |

엔진에서는 필터를 Point(Nearest)로, 압축은 없음으로 설정하고 `pivot`을 캐릭터 발밑에 맞춥니다.

칸에서 잘린 그림, 빈 칸, 고립된 도트가 있으면 굽기가 이유와 함께 실패합니다.

## 예시

스킬에 이펙트 256개가 16개 주제로 들어 있습니다. 베기, 찌르기와 사격, 타격, 불, 얼음, 번개, 물, 바람, 땅, 자연, 독, 신성, 어둠, 비전, 폭발, 상태 표시입니다. 시트를 그대로 쓰거나 에이전트에게 바꿔 달라고 하세요. 그중 다섯 개입니다.

| | |
|---|---|
| ![대지 강타](docs/assets/earth_slam.gif) | ![번개 찌르기](docs/assets/thunder_thrust.gif) |
| 대지 강타 · 스킬로 만든 결과 | 번개 찌르기 · 스킬로 만든 결과 |
| ![대검 슬래시](docs/assets/slash.gif) | ![얼음 가시](docs/assets/ice.gif) |
| 대검 슬래시 · 스킬에 든 예제 | 얼음 가시 · 스킬에 든 예제 |
| ![마력탄](docs/assets/orb.gif) | [시트 전체](docs/sheets)와 [코드 전체](skills/8way-pixel-effects/examples) |

## 에셋을 수집하는 에이전트용

| | |
|---|---|
| [`effects.json`](https://zaffre001.github.io/8way-pixel-effects/effects.json) | 이펙트마다 설명, 크기, 속도, 기준점, SHA-256, 파일 주소, 라이선스 |
| [`8way-pixel-effects-sheets.zip`](https://github.com/zaffre001/8way-pixel-effects/releases/latest/download/8way-pixel-effects-sheets.zip) | 시트와 JSON 전체를 한 번에 |
| [`llms.txt`](https://zaffre001.github.io/8way-pixel-effects/llms.txt) | 읽는 법과 받는 법을 적은 글 파일(영어) |

## 알아둘 점

- 위아래(S, N) 방향은 내려다보는 시점이라 옆 방향보다 짧아 보입니다.
- 게임 엔진에 실제로 넣어 본 시험은 아직 없습니다.
- 정지 도트 그림은 [pixel-dot-art](https://github.com/zaffre001/pixel-dot-art)를 쓰세요.

## 라이선스

- **이펙트 256개는 [CC0 1.0](docs/sheets/LICENSE)입니다.** 시트와 JSON, 예제 코드가 모두 해당합니다. 출처 표시 없이 쓰고, 고치고, 다시 배포하고, 팔아도 됩니다.
- 스킬과 굽는 도구는 [MIT](LICENSE)입니다. [Three.js](https://threejs.org)(MIT)가 들어 있습니다.

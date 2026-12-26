# 생활 카드 수채화

- OpenAI 내장 ImageGen(Codex 내장 이미지 생성)으로 이 프로젝트를 위해 생성했다. 외부 이미지와 상표는 쓰지 않았다. 별도 모델 버전은 도구에서 제공하지 않았다.
- 요청은 [그림별 설명서](../../game-2.0/revamp/6-art-briefs.md#생활-카드-70장)의 「생활 카드 70장」 표와 [55·67세 카드 28장](../../game-2.0/revamp/6-art-briefs.md#5567세-생활-카드-28장-2026-12-26) 표, [45세 카드 8장](../../game-2.0/revamp/6-art-briefs.md#45세-생활-카드-8장-2026-12-26) 표다. 원본 PNG는 `art-inbox/cards2/<카드 id>.png`(28장은 `art-inbox/cards2/final28/`, 45세 8장은 `art-inbox/cards2/final45/`)에 두고 저장소에 넣지 않는다.
- 변환은 [`npm run art:cards`](../../../scripts/art/import-life-cards.mjs)다. 내용은 고치거나 덧그리지 않았다. sharp(libvips) `lanczos3`로 900×400에 맞춰(cover) 줄이고 알파를 뺀 뒤 WebP(품질 90, effort 6, smartSubsample)로 저장했다.
- 연결: [`lifeCardArt`](../../../src/ui/lifeCardArt.ts)가 `src/assets/events/cards/<카드 id>.webp`가 있으면 그 그림을, 없으면 빌려 쓰는 수채화나 도트 그림을 쓴다. 그림 설명 글(alt)은 카드의 `draw`다. 카드 추첨·글·선택·기록은 바꾸지 않는다.
- 확인: 실제 카드 화면 [390](../../screens/game-2.0/life-cards/cards-390.jpg)·[320](../../screens/game-2.0/life-cards/cards-320.jpg), 55·67세 28장은 카드 크기로 나란히 놓은 [확인 시트](../../screens/game-2.0/life-cards/cards-late28-390.jpg)(카드 데이터가 합쳐지기 전이라 실제 카드 화면이 아니다), 45세 8장은 실제 카드 화면 [390](../../screens/game-2.0/life-cards/cards-age45-390.jpg)·[320](../../screens/game-2.0/life-cards/cards-age45-320.jpg), [검수 기록](../../../handoff/features/v2-1-art-1.md). 다시 찍는 법은 `tests/life-cards-v3-check.mjs`(자기 그림 카드는 `own-watercolor`, `follow-up` 경우, 45세 8장은 `age45-`로 시작하는 경우).

| 카드 | 제목 | 원본 | 원본 SHA-256 | 파일 |
|---|---|---|---|---|
| `acronym-meeting` | 신입의 줄임말 | 1881×836 | `5bdff618b68f66f81ec9b9e6e09f25dc2f421ba82bad9c27d31336db0bd11b77` | `cards/acronym-meeting.webp` (108,988바이트) |
| `alumni-talk` | 선배와의 대화 | 1881×836 | `d0152ad6bb78774632814b08327893850b424cc6d1a481a41bf697f5c142e5a5` | `cards/alumni-talk.webp` (120,276바이트) |
| `auto-taxi` | 운전석이 빈 택시 | 1881×836 | `06990d4bdb80131ecb745391cde40172b38ddc74fe12e97d4793ad31c1cbb28b` | `cards/auto-taxi.webp` (164,272바이트) |
| `basil-after` | 바질의 근황 | 1881×836 | `4b9ac4c5468dd7fdb6df8db409ffe49b707667a584bf47b617db774024ae569e` | `cards/basil-after.webp` (129,804바이트) |
| `basil-pot` | 계산대 옆 바질 화분 | 1881×836 | `120ffb3c44591fdc270cedf3f633eba524d9aecbb9d3ef37d492afffe37cd491` | `cards/basil-pot.webp` (123,306바이트) |
| `blood-donation` | 건물 앞 헌혈 버스 | 1881×836 | `81a08ee71c885ccd1101fabb01c24264750b2d031b35bb8f3873441ad694cfaa` | `cards/blood-donation.webp` (162,296바이트) |
| `bp-pills` | 혈압약 첫 달 | 1881×836 | `f75ca09e13c0b934725eac11b6d4476b8d1a2c7ba5906cdc165f09e0d557abfc` | `cards/bp-pills.webp` (103,904바이트) |
| `cafe-regular` | 늘 드시던 걸로요? | 1881×836 | `c319484cfe8cfedb857b4aeb04bafea8bd0e2bdc5681464fb35030effd123d59` | `cards/cafe-regular.webp` (97,184바이트) |
| `center-timetable` | 복지관에서 온 안내문 | 1881×836 | `171b7aa8eda0914da16e2f54427680e2dc0306b3fbbbaa20c02f830f2620ff88` | `cards/center-timetable.webp` (119,874바이트) |
| `checkup-clean` | 이번에는 별표가 없다 | 1881×836 | `e900073cbf66acafd24ce56f432c5098ea6ac9e2b397e515db2df7bbe83e9ef0` | `cards/checkup-clean.webp` (79,668바이트) |
| `checkup-two-stars` | 별표가 둘이 됐다 | 1881×836 | `c5b31842bbe2f3f84a7bbb432b67b69ea2eaad30e8e29bfdc424ad6377e486d3` | `cards/checkup-two-stars.webp` (72,782바이트) |
| `christmas-cake` | 크리스마스 케이크 | 1881×836 | `3e688064103d1195f0b11a698a1e1d09cc24bb76c60e2170b3457e53cb0ab5b3` | `cards/christmas-cake.webp` (142,442바이트) |
| `coin-jar` | 오래된 돼지 저금통 | 1881×836 | `8f375345c2907cf6080b83e22fbd3544daca94d4ba348e9143e3c6a6b224cf93` | `cards/coin-jar.webp` (119,268바이트) |
| `crossing-flag` | 건널목의 노란 깃발 | 1881×836 | `e39889f1925e606759ab335024e488ce9ea263f2ebf490b731534823e346cd06` | `cards/crossing-flag.webp` (158,068바이트) |
| `desk-chocolate` | 책상 위의 초콜릿 | 1881×836 | `0aa6a2656aff6afbd4150567201c4ecbef274e12ab89291e380ddff0aaac3cb8` | `cards/desk-chocolate.webp` (125,928바이트) |
| `doorstep-cat` | 택배 위의 고양이 | 1881×836 | `3b192496a6a208bc9ddae45d0b464e345475b7f53fb356a736e4600640f44a37` | `cards/doorstep-cat.webp` (133,006바이트) |
| `driverless-bus` | 기사 없는 마을버스 | 1881×836 | `5d002c7935243c2b799151c4186277eed3d94b2142a80700bf51044e8c68d9ed` | `cards/driverless-bus.webp` (167,268바이트) |
| `dye-cycle` | 3주마다 염색 | 1881×836 | `32e791e06193f41352b05b7e2da792fefdec7dbae875dff26bc25299f33f321f` | `cards/dye-cycle.webp` (119,548바이트) |
| `empty-kimchi-box` | 빈 김치통의 귀향 | 1881×836 | `9cc8b03bc116810d9a891dc6832b8311d95fb90db3b85cc05834d5fcac5342a0` | `cards/empty-kimchi-box.webp` (97,472바이트) |
| `exercise-youngest` | 체조 모임의 막내 | 1881×836 | `d1a39bfba4504fb49123667f2df23eeff0200c3075f04329d09bd5930a17882c` | `cards/exercise-youngest.webp` (184,552바이트) |
| `exit-three` | 3번 출구의 두 사람 | 1881×836 | `4ecc10e952c1d8bae8e3e85d906eacfde67ebd95362040a2fbed50ab08f3eeb2` | `cards/exit-three.webp` (151,026바이트) |
| `father-pingpong` | 복지관 탁구 대회 | 1881×836 | `c3e388e1d205c75d7ec7d291d280a395a99bb62f2f34a8500ba08e9bbf94791a` | `cards/father-pingpong.webp` (122,368바이트) |
| `fire-alarm` | 화재 경보 | 1881×836 | `c89799ae7637985f346b3a6554938d2da7c613979323a9e80cc9c010f000e66f` | `cards/fire-alarm.webp` (125,126바이트) |
| `first-birthday-party` | 친구네 돌잔치 | 1881×836 | `fd6c9d0e0c57fbe1c1bbee496878c7f586f9929e39014731cd4b34af9bf8a415` | `cards/first-birthday-party.webp` (118,452바이트) |
| `first-checkup` | 첫 건강검진 결과 | 1882×836 | `c2f744e230d573bf7d07cb60e5f2682c092fdceb99006858def1699344332b94` | `cards/first-checkup.webp` (77,580바이트) |
| `fish-bread` | 붕어빵 트럭 | 1882×836 | `38da1492c989275fb4ddb795b9670d372a9ec8f562f13bf8a2e7f370b821621e` | `cards/fish-bread.webp` (150,962바이트) |
| `flyer-face` | 전단에 실릴 얼굴 | 1881×836 | `0ca895f949a4cefe5bd9b8fbab03fcd0c8b4ba5e78547e7ca2948ccd6c6dc6c8` | `cards/flyer-face.webp` (125,240바이트) |
| `font-max` | 글씨 크기 최대 | 1881×836 | `ace0072f2cc9ef3f3f46ee2e1c68da74f9b842baee863dab30b219de18f27cd8` | `cards/font-max.webp` (133,788바이트) |
| `free-tissue` | 휴지를 준다는 2층 | 1881×836 | `4e053163ba2017718d53c7e53ad2b24b1104333432f0194d92e62ae26e3d2553` | `cards/free-tissue.webp` (115,916바이트) |
| `fridge-quiet` | 조용해진 냉장고 | 1881×836 | `6b1c6c6f008855297aff1d27f338e5ce6bb66ed483e10c5d8f6dd3bb53eb81b2` | `cards/fridge-quiet.webp` (150,512바이트) |
| `fridge-still-runs` | 고쳐 쓴 냉장고 | 1881×836 | `a15a280bfdf82b7c248d33df72d6ef942511a7f0883376a9a398fe52207ff232` | `cards/fridge-still-runs.webp` (149,764바이트) |
| `friend-cast` | 친구의 깁스 | 1881×836 | `ee6e7b5ee718343063a5043b7e9000d0d0cf6062bcf193eb69f3dd21180d46a2` | `cards/friend-cast.webp` (138,790바이트) |
| `friend-grandkids` | 친구의 손주 사진 | 1881×836 | `f171bbb5cc0daa5250932b3ef52f10ecf8be6cb19d88bcd60f56edd95fd5e3c5` | `cards/friend-grandkids.webp` (133,270바이트) |
| `friend-medal` | 친구의 완주 메달 | 1881×836 | `d85dbf099cacae77500b3612634d45cd7150c9997706dfb53250c5098fe40d2c` | `cards/friend-medal.webp` (113,198바이트) |
| `friend-moving` | 친구의 이삿날 | 1881×836 | `b417e115af11aaa81f597c557e6ca7ac62fdad4f66cef842c53c604bada58079` | `cards/friend-moving.webp` (114,044바이트) |
| `friends-mother` | 친구 어머니의 목소리 | 1881×836 | `4326b63115f11e3097bcb7bb8d6e7c0b0c0ef302f751e8113eba351a9d01f3a9` | `cards/friends-mother.webp` (124,566바이트) |
| `garden-plot` | 구청 텃밭 다섯 평 | 1881×836 | `31dcded94c1dcdf0b64d341c2caa5adbd8be81fdc4e054b426d168fb487da483` | `cards/garden-plot.webp` (195,396바이트) |
| `garden-stranger` | 심은 적 없는 것 | 1882×836 | `21b3068dfd64893bec1f5ff8bc1254193279b720f6580d442e3c5ebcdc7ffbce` | `cards/garden-stranger.webp` (196,182바이트) |
| `ginkgo-shoes` | 은행을 밟았다 | 1881×836 | `5d0d20f5142e2ffceab2bf010d48d4ec08c6482fb2a109f5a352453ea4e79e10` | `cards/ginkgo-shoes.webp` (150,112바이트) |
| `gray-hair` | 흰머리 한 가닥 | 1881×836 | `edaedd4f14251a9a365a7ab855c172d82f866767dc81be8faa340a656308621f` | `cards/gray-hair.webp` (121,392바이트) |
| `guitar-f-chord` | F 코드의 벽 | 1881×836 | `e65bea10dfe84d533334a54a33d45208b32396c0ce9c285b5722576178954826` | `cards/guitar-f-chord.webp` (129,574바이트) |
| `guitar-flyer` | 문화센터 기타 교실 | 1881×836 | `2669d9336e81f9dfb3f64290df5ed946a33d142dfbf79ff36ff75117efea8aaa` | `cards/guitar-flyer.webp` (131,934바이트) |
| `gym-pass` | 헬스장 석 달 할인 | 1881×836 | `9bcbbd0a555524d2647293aa870ca5d3ce26809371c6bc3e06ab269f6fca1402` | `cards/gym-pass.webp` (104,466바이트) |
| `hair-dye` | 흰머리의 세력 | 1881×836 | `2e6bda1c51af27738ec3d4eb3a23d09ce6ca63608b8ceb0bb8d728474c673d47` | `cards/hair-dye.webp` (113,734바이트) |
| `house-robot-trial` | 가사 로봇 한 달 체험 | 1881×836 | `a6e345ff6ac09a41ff5eb1e8d77be2b210ba15e687a82982937bf227a73d64c4` | `cards/house-robot-trial.webp` (134,552바이트) |
| `housewarming-carried` | 친구네 집들이 | 1881×836 | `4f1f09217ad0ef91a5cb9d0422fd7df2ad0a865ab899e942268c7c62b84c5526` | `cards/housewarming-carried.webp` (111,132바이트) |
| `implant-done` | 넉 달 만의 어금니 | 1881×836 | `67f09ec9d994448e8020b4f3f4f5214214fd93e98a5d129f79fef310544814e3` | `cards/implant-done.webp` (133,226바이트) |
| `janggi-coffee` | 정자의 장기판 | 1881×836 | `90ecb72511a32e197b8f5ea2c6025a11240da46a08eb2263e9258c63079a3eea` | `cards/janggi-coffee.webp` (136,326바이트) |
| `job-blank` | 직업 칸에 쓸 말 | 1881×836 | `9c62ac8ce158adfe6620ffde79f3fb7ac334ef684d4f38eb6cb324865a1a5653` | `cards/job-blank.webp` (139,580바이트) |
| `jump-rope-note` | 현관문에 붙은 쪽지 | 1881×836 | `c7e8acf454f7c8c7d1d95ac606b4df5e9d525abefd8cce18805e1105ef68966a` | `cards/jump-rope-note.webp` (116,124바이트) |
| `kid-twenty-one` | 스물한 살의 공연 | 1881×836 | `b9d0f192c9b5c221694e36923ffefe4969684f4108837ac96d182c44716f6391` | `cards/kid-twenty-one.webp` (85,522바이트) |
| `knee-stairs` | 계단과 무릎 | 1881×836 | `397e747c5e830c494622efa62a0abd919177da5329660a2a536701ec6bbe1128` | `cards/knee-stairs.webp` (119,772바이트) |
| `knee-weather` | 무릎 예보 | 1881×836 | `52d2bff9f5167ecfd9edd6202fbb18f40663736eba8cac5f8e9f2178e5bfa75a` | `cards/knee-weather.webp` (146,862바이트) |
| `laptop-coffee` | 노트북과 커피 | 1881×836 | `5169fb15a122478052a8499d075cd20842c15ea5f354d344ed974695a6f88e69` | `cards/laptop-coffee.webp` (102,410바이트) |
| `laundromat-sock` | 비 오는 날의 빨래방 | 1881×836 | `d9699c3b6b548b79256d2626ae6a9750445e13be3f2e424b1aa85b2415dc1e02` | `cards/laundromat-sock.webp` (138,976바이트) |
| `laundry-coat` | 세탁소의 겨울 외투 | 1881×836 | `3f9084e2ccdba9027d57d442ed0c34f60e7c4c8eec83b6d696ac68b7b665df33` | `cards/laundry-coat.webp` (130,928바이트) |
| `leaf-robot` | 낙엽 한 장 | 1881×836 | `e25f7a9b98dc72247123a69197ae8a4f51a0e11689f379c4d49b2fdd77f38f3a` | `cards/leaf-robot.webp` (172,952바이트) |
| `library-card` | 도서관 대출증 | 1881×836 | `2f8acefafcf96d0cae5b237ccd7fb74acb4908951a3ca904ebfef41b522fa51c` | `cards/library-card.webp` (114,642바이트) |
| `lost-wallet` | 돌아온 지갑 | 1881×836 | `1fe777af2e0ac72cd66cfd8d24209d8cb951e7ae5cf7577ea1cc3529d06201a8` | `cards/lost-wallet.webp` (112,192바이트) |
| `molar-again` | 때운 어금니 | 1881×836 | `8a2bb5a9b57e46297b68c045d08fe445d6185440da01f7592380624a69a1a1be` | `cards/molar-again.webp` (123,670바이트) |
| `molar-crack` | 어금니에 금이 갔다 | 1881×836 | `03eab17944b328cf4058bcfc0d8bfa61b2147aff61d5661486f6a587b44d7275` | `cards/molar-crack.webp` (113,106바이트) |
| `mom-sidedish` | 엄마의 반찬 택배 | 1881×836 | `e1f7771ecf88ac14c820f8186ac9550963c9e8f160d1367bb0a1cd35b463c581` | `cards/mom-sidedish.webp` (95,954바이트) |
| `mosquito` | 모기 한 마리 | 1881×836 | `75ba04fbd182d76300eb495b91a70e170d13be8205744ccd0a431104e8e58e60` | `cards/mosquito.webp` (112,120바이트) |
| `moving-rice-cake` | 옆집에서 온 이사 떡 | 1881×836 | `606825dd70516a82f693290c3aca97805b722bf04e8735ff0e9c06d5da35dee7` | `cards/moving-rice-cake.webp` (126,258바이트) |
| `new-hire-cat` | 이달의 인기 글 | 1881×836 | `206d709bc67c4ff8a03c48a687dc80176addc9281d9f89d7970974aaa5dd0670` | `cards/new-hire-cat.webp` (115,402바이트) |
| `new-hire-mistake` | 신입의 전체 메일 | 1881×836 | `279d3f936e2c89e3d2f7395292fbf6c520a9fd899ffe1aaa51853979496a867c` | `cards/new-hire-mistake.webp` (114,950바이트) |
| `new-hire-thanks` | 책상 위의 음료수 | 1881×836 | `d82b7c81cc02fb2b740010151e336644fa2600763487ceb695c0946c9369d822` | `cards/new-hire-thanks.webp` (108,832바이트) |
| `new-washer-song` | 세탁기의 노래 | 1881×836 | `c209b8618202f016edcb5549fbdcbbaf7bfe5a50421722831122936f65629af3` | `cards/new-washer-song.webp` (131,970바이트) |
| `old-loan` | 서른 해 전의 3만 원 | 1881×836 | `ade073d5a9c261aecc0f253d5427698e46426fd3cc401434e0d8b787c99b436f` | `cards/old-loan.webp` (108,710바이트) |
| `old-me-mail` | 보낸 사람은 나 | 1881×836 | `e4f2b5b6a9c201c9758b7eeca6689fd39490d74c93567104adb01a40813f24a3` | `cards/old-me-mail.webp` (127,184바이트) |
| `old-phone` | 스물아홉의 전화기 | 1881×836 | `71e3aba8639d7f12ecfa62ec1c2af0ca6618ab9e4e54a87004394c640bd53329` | `cards/old-phone.webp` (138,018바이트) |
| `own-voice-call` | 내 목소리로 온 전화 | 1881×836 | `5d57835a5c5c79499496d9fa9d6c5e7dd084490113882f9cc887e83e6f4fa470` | `cards/own-voice-call.webp` (118,180바이트) |
| `paper-plane` | 종이비행기 주문 | 1881×836 | `6ef521dce1de286913c7f9d1e21a4bf8ed751d31117533400fd51a69f92f5a44` | `cards/paper-plane.webp` (173,490바이트) |
| `park-exercise` | 공원의 체조 모임 | 1881×836 | `30dcd257d386a55e16505808bf7b255fd57f411e35dcd75d03d95c09b2cfaa42` | `cards/park-exercise.webp` (185,438바이트) |
| `phone-face-down` | 먼저 보는 사람이 산다 | 1881×836 | `da0e847bc72094b2b6f486eb1705a02ef9e22fcc552602c476b03ebcca41c27e` | `cards/phone-face-down.webp` (96,716바이트) |
| `photo-booth` | 사진 기계의 제안 | 1881×836 | `3e3595fba1e9c57eff2386af724fafc3da995e9d448d1d4feeaa15013a266e35` | `cards/photo-booth.webp` (96,376바이트) |
| `pill-box` | 요일 약통 | 1881×836 | `d0afdb1d7ea8ee528e7659e615bcb8690ad3d043e68f6aff2945de6a504121d1` | `cards/pill-box.webp` (137,458바이트) |
| `potato-box` | 친구의 감자 상자 | 1881×836 | `10c1db1b749d7dc1c4d01ba38288d576b42e31c9f30204599d1351e4f65e3422` | `cards/potato-box.webp` (139,006바이트) |
| `reading-glasses` | 메뉴판이 멀어졌다 | 1881×836 | `9f890520e1162363e21ed57337d47da0f537f3b1796e5cd995f3209ddba9f2e5` | `cards/reading-glasses.webp` (112,564바이트) |
| `retro-menu` | 추억의 2020년대 메뉴 | 1881×836 | `e2488dd079533b8df5fd7a149ca40437ddcedd64f21bc791ed097991fb038f4c` | `cards/retro-menu.webp` (140,032바이트) |
| `robot-delivery` | 배달 로봇의 한계 | 1881×836 | `d849e2db7c5505be0259a2db13f80dfae2505b5db3f76fe88df335d03a169746` | `cards/robot-delivery.webp` (140,728바이트) |
| `robot-fridge` | 로봇의 냉장고 정리 | 1881×836 | `1537ec2e84df4098f4935f5c1db765ff22e2a5f6c6ef6c05b2c7c5b590973264` | `cards/robot-fridge.webp` (126,970바이트) |
| `seat-offer` | 처음 받은 자리 양보 | 1881×836 | `a4fd1b4b79bc608ea5b6af0b0915fdd43ba9f89043ebfbe3b17404591aac4114` | `cards/seat-offer.webp` (118,784바이트) |
| `self-review` | 올해 한 일 다섯 줄 | 1881×836 | `0259ad4269f6b79baa4ffb5d6e4019315579a2858de360a2f943fec83c7486fe` | `cards/self-review.webp` (129,320바이트) |
| `senior-gate` | 개찰구의 다른 소리 | 1881×836 | `b4a761524003361d3f6e4f640b46209ac3b4cb0e15afcb7c50c9b512e70da7df` | `cards/senior-gate.webp` (141,282바이트) |
| `short-two-thousand` | 계산대의 2천 원 | 1881×836 | `5a07841c99cdf6bb1c5192945fe84f4867e0640a14681bb37680e7e39a9f1264` | `cards/short-two-thousand.webp` (112,676바이트) |
| `silver-hair` | 은발이라는 말 | 1881×836 | `79507c88a35dbe3bb1afefbaa932a798b43f861af6a277cea4dc1472109aaa48` | `cards/silver-hair.webp` (109,172바이트) |
| `sleep-order` | 잠꼬대로 한 주문 | 1881×836 | `09576a7ab314d8b6de6e813a3f24ab9680c4d983562c47606ba29987667e7ce7` | `cards/sleep-order.webp` (127,418바이트) |
| `snow-slip-old` | 눈길에서 미끄러졌다 | 1881×836 | `a7a64139b200f70e8cda2c1cabcff342aa5bc6c91b7bb71316057ef8a28cd54d` | `cards/snow-slip-old.webp` (155,746바이트) |
| `snow-slip-young` | 눈길에서 미끄러졌다 | 1881×836 | `5cd64c59d5ee0794fc7f24d82efc8aa15eff8a90393467115e1df37c064ded39` | `cards/snow-slip-young.webp` (162,690바이트) |
| `song-contest` | 동네 노래자랑 예선 | 1881×836 | `a6d754fb96df0cb32ab3554007317d4852301b9f044703691f70462bbd34712d` | `cards/song-contest.webp` (119,954바이트) |
| `spring-one-tree` | 점심시간의 벚꽃 | 1881×836 | `d410173ce88de31bd46f965dd2357b5ae42c4a9d13586c1fbd82d5fd5eeb54f4` | `cards/spring-one-tree.webp` (195,378바이트) |
| `talking-fridge` | 말이 많은 냉장고 | 1881×836 | `b2167ef1be34affd83f63c0e731adb48bad3dc4acb9c59157de288dc67b6d97b` | `cards/talking-fridge.webp` (141,884바이트) |
| `tasting-robot` | 시식 로봇의 기억력 | 1881×836 | `1ca66282b1837232fcd961db9929e518243d3ecab41bbea71debaccf9ad6d386` | `cards/tasting-robot.webp` (142,092바이트) |
| `three-glasses` | 돋보기가 세 개 | 1881×836 | `cbdf0850189be36660d31a01dfda1fc8cd7f59989fba2059fbb1ba21d3376243` | `cards/three-glasses.webp` (123,024바이트) |
| `tv-volume` | 텔레비전 소리 28 | 1881×836 | `2a5a1926984a0ac4ce782933b43b751108e4b88b479725819800fa65a4ddd8ba` | `cards/tv-volume.webp` (128,562바이트) |
| `two-servings` | 2인분부터 됩니다 | 1881×836 | `6012075f8a0c7e7b680f547f7a928e8fdb048c27537870e56eaaa556c3e01a3c` | `cards/two-servings.webp` (145,132바이트) |
| `used-washer-walks` | 걸어 다니는 세탁기 | 1881×836 | `cb74049bb9a84544dfb95885fd8ef98c678fc52a42f8933ac2b77c9e62ac718a` | `cards/used-washer-walks.webp` (136,428바이트) |
| `vending-two` | 자판기가 두 개를 줬다 | 1881×836 | `edcba12f7793d3d25513a52a3867baafc908e4facd53924619eb583879a46629` | `cards/vending-two.webp` (132,878바이트) |
| `washer-broke` | 세탁기가 멈췄다 | 1881×836 | `0fb56fd8d1c6f178de69ac520aa6c8c72f77d68e9f89e3b6d474ec6ec7b3ccca` | `cards/washer-broke.webp` (131,798바이트) |
| `wave-stranger` | 아는 척하는 사람 | 1881×836 | `f4ac3c9a431a4330d4fa5f3feb73685dcfd0478e72b087bada9a2f3055ad7216` | `cards/wave-stranger.webp` (155,812바이트) |
| `weekday-lunch` | 평일 낮의 식당 | 1881×836 | `01abf1478c4dd951fedafc4f50fd2ee4a21da4423357536552c6b89341accf7b` | `cards/weekday-lunch.webp` (108,930바이트) |
| `wish-tree` | 로비의 소원 트리 | 1881×836 | `d95848ec41546c00efe5a9441e115580cd6e14367b23aa65f643a33680b17a02` | `cards/wish-tree.webp` (158,300바이트) |
| `wrist-band` | 손목 밴드의 잔소리 | 1881×836 | `62d9e0d41a92a6cf74f507f7ca0902aa3f856150fccde69d5fb2d621375d48f5` | `cards/wrist-band.webp` (91,226바이트) |
| `year-spending` | 올해의 소비 1위 | 1881×836 | `177f7593125bd623c70035c3b1c0e6e19e97d4603bafb75002d706da2d39086f` | `cards/year-spending.webp` (128,400바이트) |
| `young-man` | 젊은 양반 | 1881×836 | `343e2f40551283d7b5e3a1c8c60899fed65aae4acb1df0db0a4f5fb430a305ca` | `cards/young-man.webp` (132,988바이트) |

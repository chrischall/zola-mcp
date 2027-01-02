# Changelog

## [2.5.0](https://github.com/chrischall/zola-mcp/compare/v2.4.1...v2.5.0) (2027-01-02)


### Features

* **guests:** set RSVPs, add a partner, and filter the guest list ([#356](https://github.com/chrischall/zola-mcp/issues/356)) ([d35eb50](https://github.com/chrischall/zola-mcp/commit/d35eb50681468de37bc7301ee7a138c55daabf43))

## [2.4.1](https://github.com/chrischall/zola-mcp/compare/v2.4.0...v2.4.1) (2027-01-02)


### Bug Fixes

* **events:** show RSVP counts after RSVPs close, and use local event dates ([#352](https://github.com/chrischall/zola-mcp/issues/352)) ([b945176](https://github.com/chrischall/zola-mcp/commit/b94517601b51a9a3777d1f717797b7e038792ef2))
* keep Zola's field names in seating and dashboard results ([#355](https://github.com/chrischall/zola-mcp/issues/355)) ([5137c04](https://github.com/chrischall/zola-mcp/commit/5137c049fb721406beff86f5f56f9532f96cea47))
* return much smaller dashboard, page and catalog search results ([#353](https://github.com/chrischall/zola-mcp/issues/353)) ([de930f0](https://github.com/chrischall/zola-mcp/commit/de930f02a5c918a06f17d867bbfe3a750811733d))
* **seating:** list the guests who are really unseated, and hide contact details ([#350](https://github.com/chrischall/zola-mcp/issues/350)) ([35542f1](https://github.com/chrischall/zola-mcp/commit/35542f14f4fa080e8aa90b24c3aecd284ca46d40))
* start the server when it is launched with npx ([#344](https://github.com/chrischall/zola-mcp/issues/344)) ([406f476](https://github.com/chrischall/zola-mcp/commit/406f476ed5b6ac3ac82d243c9cec259a6691546f))


### Documentation

* **guests:** record how guest tags work ([#342](https://github.com/chrischall/zola-mcp/issues/342)) ([2ed3a65](https://github.com/chrischall/zola-mcp/commit/2ed3a65a528eb9b305390b94608e0b2703286637))

## [2.4.0](https://github.com/chrischall/zola-mcp/compare/v2.3.3...v2.4.0) (2027-01-02)


### Features

* **guests:** add update_guest to edit email, phone and name ([#337](https://github.com/chrischall/zola-mcp/issues/337)) ([2fe62da](https://github.com/chrischall/zola-mcp/commit/2fe62da5d5fd1e7ec41a32fda7c7c9890e1f729e))


### Bug Fixes

* **guests:** refuse child email and phone edits that Zola drops ([#340](https://github.com/chrischall/zola-mcp/issues/340)) ([92856cd](https://github.com/chrischall/zola-mcp/commit/92856cd5226e96d06a353eefc6a4bc7c28e3b3ce))
* **guests:** refuse partner email and phone edits that Zola drops ([#339](https://github.com/chrischall/zola-mcp/issues/339)) ([e11ff7d](https://github.com/chrischall/zola-mcp/commit/e11ff7d49b8fee2b6b3ddba0936441cbc6b7ca1b))

## [2.3.3](https://github.com/chrischall/zola-mcp/compare/v2.3.2...v2.3.3) (2026-12-31)


### Bug Fixes

* **deps:** bump @chrischall/mcp-utils to 3.17.2 and fetchproxy to 3.10.1 ([#336](https://github.com/chrischall/zola-mcp/issues/336)) ([e77d200](https://github.com/chrischall/zola-mcp/commit/e77d2002844b02941ebc46770210ddafffdb4ead))
* **deps:** bump @fetchproxy/bootstrap from 3.9.0 to 3.10.0 in the production-dependencies group ([#334](https://github.com/chrischall/zola-mcp/issues/334)) ([fb3e1f5](https://github.com/chrischall/zola-mcp/commit/fb3e1f5609ebf627164e96186df8cd404884a6f2))

## [2.3.2](https://github.com/chrischall/zola-mcp/compare/v2.3.1...v2.3.2) (2026-12-23)


### Bug Fixes

* **deps:** bump @chrischall/mcp-utils to 3.17.1 ([#331](https://github.com/chrischall/zola-mcp/issues/331)) ([f725491](https://github.com/chrischall/zola-mcp/commit/f725491d8e22d7433e467239242e44e992a67a80))

## [2.3.1](https://github.com/chrischall/zola-mcp/compare/v2.3.0...v2.3.1) (2026-12-20)


### Bug Fixes

* **deps:** bump @modelcontextprotocol/server from 2.5.0 to 2.6.0 in the production-dependencies group ([#328](https://github.com/chrischall/zola-mcp/issues/328)) ([bea9021](https://github.com/chrischall/zola-mcp/commit/bea90219d3af7472a495982b2fb4ad76e02d43f1))

## [2.3.0](https://github.com/chrischall/zola-mcp/compare/v2.2.3...v2.3.0) (2026-12-18)


### Features

* **events,budget:** limit list_events and get_budget to a date range ([#326](https://github.com/chrischall/zola-mcp/issues/326)) ([f9d281c](https://github.com/chrischall/zola-mcp/commit/f9d281c0f0002f14c161ae3174c09a93982d6381))


### Bug Fixes

* adopt mcp-utils 3.13 shared kit (brief view, mint hints, bridge port) ([#321](https://github.com/chrischall/zola-mcp/issues/321)) ([4fe00c6](https://github.com/chrischall/zola-mcp/commit/4fe00c6577539ed91df387a1efc1d061ff83df36))
* **deps:** bump mcp-utils to 3.13.1 and address 3.13 kit review follow-ups ([#323](https://github.com/chrischall/zola-mcp/issues/323)) ([58649cc](https://github.com/chrischall/zola-mcp/commit/58649cca61ad3dafa67ae5b50f8049887f56c05a))
* **deps:** bump the production-dependencies group with 3 updates ([241c34b](https://github.com/chrischall/zola-mcp/commit/241c34b8ae34d7b78fc4d2c2f6123fc047d0ec84))
* **deps:** bump the security group across 1 directory with 2 updates ([e54be64](https://github.com/chrischall/zola-mcp/commit/e54be64221456bbedb5c5919681b1d2134d9f8ec))

## [2.2.3](https://github.com/chrischall/zola-mcp/compare/v2.2.2...v2.2.3) (2026-12-03)


### Bug Fixes

* **client:** accept accounts that have no registry (thanks @mewelling) ([#314](https://github.com/chrischall/zola-mcp/issues/314)) ([5370166](https://github.com/chrischall/zola-mcp/commit/53701664053779d7e5cdcd2a538c90a22ef84dad))
* **deps:** bump the production-dependencies group with 3 updates ([#312](https://github.com/chrischall/zola-mcp/issues/312)) ([536beb6](https://github.com/chrischall/zola-mcp/commit/536beb66e7a853192f5c4bcc8ca77f64b888d3d0))

## [2.2.2](https://github.com/chrischall/zola-mcp/compare/v2.2.1...v2.2.2) (2026-11-07)


### Bug Fixes

* **deps:** upgrade @chrischall/mcp-utils to 3.7.2 so uploads carry only the file's bytes ([#310](https://github.com/chrischall/zola-mcp/issues/310)) ([74f967c](https://github.com/chrischall/zola-mcp/commit/74f967c660cff4fb1ccc17e053966b5d17bf5cc1))
* **invitations:** deliver preview_qrcode with a bare image type and a size cap ([#308](https://github.com/chrischall/zola-mcp/issues/308)) ([c92560e](https://github.com/chrischall/zola-mcp/commit/c92560e5b25e8bb5d0d448d06d825c5eed32c226))

## [2.2.1](https://github.com/chrischall/zola-mcp/compare/v2.2.0...v2.2.1) (2026-11-04)


### Bug Fixes

* **brief:** align the brief view with the fleet contract ([#305](https://github.com/chrischall/zola-mcp/issues/305)) ([8c5d994](https://github.com/chrischall/zola-mcp/commit/8c5d9949e066e01fb424c68c06f4ae02550a4184))

## [2.2.0](https://github.com/chrischall/zola-mcp/compare/v2.1.12...v2.2.0) (2026-11-04)


### Features

* context-group hints, a brief view on events, inquiries and budget ([#301](https://github.com/chrischall/zola-mcp/issues/301)) ([c1d8015](https://github.com/chrischall/zola-mcp/commit/c1d80155eb25103833396f8e9844593c6d03ed5a))


### Documentation

* **claude:** document the brief view on list_events, list_inquiries and get_budget ([#304](https://github.com/chrischall/zola-mcp/issues/304)) ([bcb7959](https://github.com/chrischall/zola-mcp/commit/bcb79591979d2b7bcddb2ed6fb14fee1079db975))

## [2.1.12](https://github.com/chrischall/zola-mcp/compare/v2.1.11...v2.1.12) (2026-11-02)


### Bug Fixes

* **deps:** bump dotenv from 18.0.6 to 18.0.8 in the production-dependencies group ([#291](https://github.com/chrischall/zola-mcp/issues/291)) ([a961f15](https://github.com/chrischall/zola-mcp/commit/a961f159598b994843e3a0ecb2d54a51322283aa))
* **deps:** bump the production-dependencies group across 1 directory with 2 updates ([#297](https://github.com/chrischall/zola-mcp/issues/297)) ([abee564](https://github.com/chrischall/zola-mcp/commit/abee564a5fcfade2634cd4c559b6f6cbce91e956))
* **deps:** bump the production-dependencies group with 3 updates ([#295](https://github.com/chrischall/zola-mcp/issues/295)) ([1a9eaf3](https://github.com/chrischall/zola-mcp/commit/1a9eaf30a4c3868730398901b50cf230e7e2784f))
* **guests:** accept any add_guest affiliation, case-insensitive ([#300](https://github.com/chrischall/zola-mcp/issues/300)) ([69d8135](https://github.com/chrischall/zola-mcp/commit/69d813535c1006f2b635bfcad42f85ce8fb6ba71))
* **guests:** add_guest 400 — omit empty name fields; add event_ids + address ([#298](https://github.com/chrischall/zola-mcp/issues/298)) ([aa63bf6](https://github.com/chrischall/zola-mcp/commit/aa63bf6ddcd701847a6c9533a00e8bae55af40ff))


### Documentation

* **mint:** add sample prompts for the public catalog ([#294](https://github.com/chrischall/zola-mcp/issues/294)) ([6796cd8](https://github.com/chrischall/zola-mcp/commit/6796cd862f30212e8d3ea4f6aae66c13c9e699de))

## [2.1.11](https://github.com/chrischall/zola-mcp/compare/v2.1.10...v2.1.11) (2026-10-16)


### Bug Fixes

* **deps:** bump the production-dependencies group with 2 updates ([#285](https://github.com/chrischall/zola-mcp/issues/285)) ([e0e8ac3](https://github.com/chrischall/zola-mcp/commit/e0e8ac3606d97047f95f2e07410b5799a509bbc4))
* flag unknown write outcomes, mark in-place updates destructive, refuse duplicate guest groups ([#286](https://github.com/chrischall/zola-mcp/issues/286)) ([afd8a22](https://github.com/chrischall/zola-mcp/commit/afd8a228a7c1178bd8a14b6ea77e631b01163297))
* **plugin:** launch the published package so marketplace installs start ([#287](https://github.com/chrischall/zola-mcp/issues/287)) ([f076aed](https://github.com/chrischall/zola-mcp/commit/f076aed5db0ce818642f6e46e231d20ac1bced6f))


### Documentation

* make AGENTS.md a symlink to CLAUDE.md ([#282](https://github.com/chrischall/zola-mcp/issues/282)) ([5b47604](https://github.com/chrischall/zola-mcp/commit/5b4760496f7698472e491a27571cd12c89d161fc))

## [2.1.10](https://github.com/chrischall/zola-mcp/compare/v2.1.9...v2.1.10) (2026-10-09)


### Bug Fixes

* annotate tools truthfully and sync manifests with the served tools ([#280](https://github.com/chrischall/zola-mcp/issues/280)) ([ac086a4](https://github.com/chrischall/zola-mcp/commit/ac086a4d5afe465ca6b14211251ce2bf3ea448af))
* declare the plugin MCP config under the mcpServers key Claude Code reads ([#281](https://github.com/chrischall/zola-mcp/issues/281)) ([80bf7ff](https://github.com/chrischall/zola-mcp/commit/80bf7ff243cdeaf64d47d093e7c6d064d1a4cefd))
* **deps:** bump source-map-js from 1.2.1 to 1.2.2 in the security group across 1 directory ([#278](https://github.com/chrischall/zola-mcp/issues/278)) ([379dc3e](https://github.com/chrischall/zola-mcp/commit/379dc3e55b1ae8c86bd63d01510c87e8a5bc82d9))
* **deps:** drop unused @fetchproxy/server dependency ([#277](https://github.com/chrischall/zola-mcp/issues/277)) ([65f3d32](https://github.com/chrischall/zola-mcp/commit/65f3d32d16b1fe355288f8aa3623a8b46a58b8d9))
* **deps:** update @chrischall/mcp-utils to 3.0.0 ([#279](https://github.com/chrischall/zola-mcp/issues/279)) ([2204e89](https://github.com/chrischall/zola-mcp/commit/2204e8992060d8cee4ec91088c4f0d8f458facf6))
* resolve low-severity audit findings ([#275](https://github.com/chrischall/zola-mcp/issues/275)) ([79e6c17](https://github.com/chrischall/zola-mcp/commit/79e6c176a5e4deaaa7a154e5496dd3201c154f9e))

## [2.1.9](https://github.com/chrischall/zola-mcp/compare/v2.1.8...v2.1.9) (2026-10-07)


### Bug Fixes

* **deps:** retry browser-bridge connections awaiting approval and add MCP_CONFIRM_ELICITATION=off ([#272](https://github.com/chrischall/zola-mcp/issues/272)) ([13d0bad](https://github.com/chrischall/zola-mcp/commit/13d0bad41fdfa8d172b55daf0fff0a3b374fb05e))


### Documentation

* document MCP_CONFIRM_ELICITATION ([#274](https://github.com/chrischall/zola-mcp/issues/274)) ([3bd2f1f](https://github.com/chrischall/zola-mcp/commit/3bd2f1f64c4630e30339cbb6b8d7990e1ae871ae))

## [2.1.8](https://github.com/chrischall/zola-mcp/compare/v2.1.7...v2.1.8) (2026-10-05)


### Bug Fixes

* **deps:** bump the production-dependencies group with 3 updates ([#269](https://github.com/chrischall/zola-mcp/issues/269)) ([b262836](https://github.com/chrischall/zola-mcp/commit/b262836f6b464f0d139fe60ac4a92a83f68545b6))
* **deps:** require @chrischall/mcp-utils 2.14.0 and MCP SDK 2.3.0 ([#271](https://github.com/chrischall/zola-mcp/issues/271)) ([61f4247](https://github.com/chrischall/zola-mcp/commit/61f4247f849b4af0f231d1b65f11c0f8699b0c6e))

## [2.1.7](https://github.com/chrischall/zola-mcp/compare/v2.1.6...v2.1.7) (2026-10-03)


### Bug Fixes

* **deps:** adopt @chrischall/mcp-utils 2.12.0 extractNextDataText for the registry page ([#264](https://github.com/chrischall/zola-mcp/issues/264)) ([a3a7a32](https://github.com/chrischall/zola-mcp/commit/a3a7a32d63d911149b0fc631e54163991bca5a72))
* **deps:** bump @chrischall/mcp-utils to 2.10.0 ([#261](https://github.com/chrischall/zola-mcp/issues/261)) ([998c78f](https://github.com/chrischall/zola-mcp/commit/998c78f693931a25315320d4d732f5f9830d70b1))
* **deps:** bump @chrischall/mcp-utils to 2.13.0 ([#266](https://github.com/chrischall/zola-mcp/issues/266)) ([68c3974](https://github.com/chrischall/zola-mcp/commit/68c3974057a6f887132811416a1c11875deccc92))
* keep write approvals valid across a hosted restart (mcp-utils 2.11.0) ([#263](https://github.com/chrischall/zola-mcp/issues/263)) ([72d4c02](https://github.com/chrischall/zola-mcp/commit/72d4c021fc27739263ecca8faa4337cd89a65527))


### Documentation

* stop telling agents to arm the release PR ([#265](https://github.com/chrischall/zola-mcp/issues/265)) ([c3d3506](https://github.com/chrischall/zola-mcp/commit/c3d350670a87a90adf7fc9f7e79c8a3ae40faebc))

## [2.1.6](https://github.com/chrischall/zola-mcp/compare/v2.1.5...v2.1.6) (2026-10-02)


### Bug Fixes

* report a CloudFront block as edge_blocked, not a rejected credential ([#259](https://github.com/chrischall/zola-mcp/issues/259)) ([a9ff5ed](https://github.com/chrischall/zola-mcp/commit/a9ff5edfc63ca2f868493091c9bf11df2c0f2c85))

## [2.1.5](https://github.com/chrischall/zola-mcp/compare/v2.1.4...v2.1.5) (2026-09-27)


### Bug Fixes

* **deps:** bump dotenv from 18.0.2 to 18.0.3 in the production-dependencies group ([#258](https://github.com/chrischall/zola-mcp/issues/258)) ([f5fb17d](https://github.com/chrischall/zola-mcp/commit/f5fb17d528027019ce184920c2d5be249724c0f1))
* **deps:** move to [@fetchproxy](https://github.com/fetchproxy) 3.4 for ContextMint Bridge errors, capability subsets and managed pins ([#251](https://github.com/chrischall/zola-mcp/issues/251)) ([199e975](https://github.com/chrischall/zola-mcp/commit/199e97566c6cde8996e1cf0fda27c9c3e6817964))
* **deps:** move to @chrischall/mcp-utils 2.8 and [@fetchproxy](https://github.com/fetchproxy) 3.4.1 for clearer browser-bridge errors ([#256](https://github.com/chrischall/zola-mcp/issues/256)) ([95213b7](https://github.com/chrischall/zola-mcp/commit/95213b72777dbe363b93cab2d5d292666d2d08eb))
* **server:** name ContextMint Bridge in server.json's refresh-token hint ([#254](https://github.com/chrischall/zola-mcp/issues/254)) ([0e8a558](https://github.com/chrischall/zola-mcp/commit/0e8a558dfbeb70a3b2928c31e8d0213454becf81))

## [2.1.4](https://github.com/chrischall/zola-mcp/compare/v2.1.3...v2.1.4) (2026-09-25)


### Bug Fixes

* **deps:** bump dotenv from 17.4.2 to 18.0.2 in the production-majors group ([#247](https://github.com/chrischall/zola-mcp/issues/247)) ([dc63d23](https://github.com/chrischall/zola-mcp/commit/dc63d233883afb00ae01074f48f10a60ee19f008))
* **tools:** confirm irreversible Zola writes and keep guest contact details out of list_guests ([#249](https://github.com/chrischall/zola-mcp/issues/249)) ([68eb508](https://github.com/chrischall/zola-mcp/commit/68eb508d3651afc30c37335229ee9d91383cd796))

## [2.1.3](https://github.com/chrischall/zola-mcp/compare/v2.1.2...v2.1.3) (2026-09-23)


### Bug Fixes

* resolve 2026-09-23 audit mediums (update_event wipe, unseated guests, multi-unit reconcile, path encoding, destructive hints, PII) ([#243](https://github.com/chrischall/zola-mcp/issues/243)) ([fc0002a](https://github.com/chrischall/zola-mcp/commit/fc0002ab340e62ed3014a4d9847584829ef5901b))

## [2.1.2](https://github.com/chrischall/zola-mcp/compare/v2.1.1...v2.1.2) (2026-09-23)


### Bug Fixes

* **deps:** require zod ^4.6.5 to match @chrischall/mcp-utils 2.4.0 ([#242](https://github.com/chrischall/zola-mcp/issues/242)) ([d3cc718](https://github.com/chrischall/zola-mcp/commit/d3cc71882c19482d484116677741b7c2d019f2bf))
* **deps:** upgrade @chrischall/mcp-utils to 2.4.0 and @fetchproxy/* to 3.2.0 ([#240](https://github.com/chrischall/zola-mcp/issues/240)) ([1b7a361](https://github.com/chrischall/zola-mcp/commit/1b7a361a6957f99e3c0e5a4ae162aa76ca39d906))

## [2.1.1](https://github.com/chrischall/zola-mcp/compare/v2.1.0...v2.1.1) (2026-09-21)


### Documentation

* AGENTS.md pointed at a directory that does not exist ([#237](https://github.com/chrischall/zola-mcp/issues/237)) ([26f7676](https://github.com/chrischall/zola-mcp/commit/26f7676bb6b3a93aa04c61253f783a700277a0b9))

## [2.1.0](https://github.com/chrischall/zola-mcp/compare/v2.0.0...v2.1.0) (2026-09-19)


### Features

* **deps:** take mcp-utils 1.0.0 so server/discover answers ([#232](https://github.com/chrischall/zola-mcp/issues/232)) ([b61ce14](https://github.com/chrischall/zola-mcp/commit/b61ce143bd3404e1ef9a9b92c735da0d12387189))

## [2.0.0](https://github.com/chrischall/zola-mcp/compare/v1.12.4...v2.0.0) (2026-09-19)


### ⚠ BREAKING CHANGES

* **mcp:** migrate server to SDK v2 ([#230](https://github.com/chrischall/zola-mcp/issues/230))

### Features

* **mcp:** migrate server to SDK v2 ([#230](https://github.com/chrischall/zola-mcp/issues/230)) ([b90ad82](https://github.com/chrischall/zola-mcp/commit/b90ad82e66a861fa9c574a505075859800757d00))

## [1.12.4](https://github.com/chrischall/zola-mcp/compare/v1.12.3...v1.12.4) (2026-09-15)


### Bug Fixes

* **deps:** @fetchproxy/server 3.0.1 — capped peer frames, logged load drops, atomic identity writes ([#227](https://github.com/chrischall/zola-mcp/issues/227)) ([54e92c2](https://github.com/chrischall/zola-mcp/commit/54e92c224c95f499d25973a656976b4a2dccc669))

## [1.12.3](https://github.com/chrischall/zola-mcp/compare/v1.12.2...v1.12.3) (2026-09-14)


### Bug Fixes

* **deps:** @fetchproxy/server 2.11.3, so the hosted extension pin persists ([#222](https://github.com/chrischall/zola-mcp/issues/222)) ([1c837a0](https://github.com/chrischall/zola-mcp/commit/1c837a06010624b090d2bc97a5ea7537df01333f))
* **deps:** @fetchproxy/server 3.0.0 — protocol v4 (forward secrecy, AAD over the frame) ([#226](https://github.com/chrischall/zola-mcp/issues/226)) ([965fa99](https://github.com/chrischall/zola-mcp/commit/965fa99b1d22c2c9daf9dd5d722c63787905d9d5))
* **deps:** bump the production-dependencies group with 2 updates ([90bc1cf](https://github.com/chrischall/zola-mcp/commit/90bc1cf94773283ba57aac8a0a0923ee43b4248e))

## [1.12.2](https://github.com/chrischall/zola-mcp/compare/v1.12.1...v1.12.2) (2026-09-10)


### Bug Fixes

* **deps:** @fetchproxy/server 2.10.0 and @chrischall/mcp-utils 0.26.1 ([#219](https://github.com/chrischall/zola-mcp/issues/219)) ([6c1cca0](https://github.com/chrischall/zola-mcp/commit/6c1cca06d5dc98883309a4592b140f07e8d06a63))
* **deps:** declare the peer floors mcp-utils 0.26.1 requires ([#220](https://github.com/chrischall/zola-mcp/issues/220)) ([7888f7b](https://github.com/chrischall/zola-mcp/commit/7888f7b8c7f9830b448689ca80e8cc1e63fef49e))
* **deps:** take @fetchproxy/server 2.9.1 so a pairing prompt survives ([#217](https://github.com/chrischall/zola-mcp/issues/217)) ([62aea71](https://github.com/chrischall/zola-mcp/commit/62aea71beb5b959813598c9bcab9786c62067c0a))

## [1.12.1](https://github.com/chrischall/zola-mcp/compare/v1.12.0...v1.12.1) (2026-09-09)


### Bug Fixes

* **deps:** bump hono from 4.13.0 to 4.13.7 ([#216](https://github.com/chrischall/zola-mcp/issues/216)) ([b805881](https://github.com/chrischall/zola-mcp/commit/b805881f5151ead7eccbc25d2e698c3eaa63b36b))
* **deps:** require @fetchproxy/server ^2.7.0, the first that reads FETCHPROXY_IDENTITY_DIR ([#214](https://github.com/chrischall/zola-mcp/issues/214)) ([ed32e7e](https://github.com/chrischall/zola-mcp/commit/ed32e7e3ba2449f86cccc467d1b124e7254cf15b))

## [1.12.0](https://github.com/chrischall/zola-mcp/compare/v1.11.0...v1.12.0) (2026-09-04)


### Features

* **tools:** minify every response — no formatting whitespace on any payload ([#201](https://github.com/chrischall/zola-mcp/issues/201)) ([6b9dae1](https://github.com/chrischall/zola-mcp/commit/6b9dae1d06d0b97fd2cf1a49909984ee6121ac9e))


### Refactor

* **tools:** drop the unused src/view.ts scaffolding ([#204](https://github.com/chrischall/zola-mcp/issues/204)) ([49d3200](https://github.com/chrischall/zola-mcp/commit/49d32006303f32547ead7ae6cd0260f2cb007a9c))


### Documentation

* point projectRegistryItem at src/registry-collection.ts ([#206](https://github.com/chrischall/zola-mcp/issues/206)) ([2123d18](https://github.com/chrischall/zola-mcp/commit/2123d1882ee10be0f340ef47ae29da9ba78add85))

## [1.11.0](https://github.com/chrischall/zola-mcp/compare/v1.10.0...v1.11.0) (2026-08-30)


### Features

* add zola_healthcheck ([#188](https://github.com/chrischall/zola-mcp/issues/188)) ([d8e1265](https://github.com/chrischall/zola-mcp/commit/d8e1265dd1aa33b6824fa3eed046032e5b9aceab)), closes [#189](https://github.com/chrischall/zola-mcp/issues/189)

## [1.10.0](https://github.com/chrischall/zola-mcp/compare/v1.9.0...v1.10.0) (2026-08-29)


### Features

* **auth:** cache the bootstrapped refresh token so hosted cold starts need no browser ([#183](https://github.com/chrischall/zola-mcp/issues/183)) ([3a56ad5](https://github.com/chrischall/zola-mcp/commit/3a56ad528d734d2c6b520ced4af1515198909200))

## [1.9.0](https://github.com/chrischall/zola-mcp/compare/v1.8.1...v1.9.0) (2026-08-29)


### Features

* **deps:** take @fetchproxy/server 2.2.0 so the concentrator can bind its sandbox address ([#181](https://github.com/chrischall/zola-mcp/issues/181)) ([dfe2a60](https://github.com/chrischall/zola-mcp/commit/dfe2a60e329af00c5539d77162b3bfda865a45ad))

## [1.8.1](https://github.com/chrischall/zola-mcp/compare/v1.8.0...v1.8.1) (2026-08-28)


### Bug Fixes

* **egress:** declare only the hosts the server process dials in mint.yaml ([#179](https://github.com/chrischall/zola-mcp/issues/179)) ([b6a4098](https://github.com/chrischall/zola-mcp/commit/b6a40986fc9e68bf880303b344d68503f70180e1))

## [1.8.0](https://github.com/chrischall/zola-mcp/compare/v1.7.5...v1.8.0) (2026-08-26)


### Features

* **release:** publish zola-api alongside zola ([#177](https://github.com/chrischall/zola-mcp/issues/177)) ([2be795b](https://github.com/chrischall/zola-mcp/commit/2be795b0b030f26e374e29604e95dfa1bbb05ef8))


### Bug Fixes

* match the manifest inventory's own formatting for mint.yaml ([#173](https://github.com/chrischall/zola-mcp/issues/173)) ([ca1712b](https://github.com/chrischall/zola-mcp/commit/ca1712b67894e8c450de75d19aba451e8f9e82a1))

## [1.7.5](https://github.com/chrischall/zola-mcp/compare/v1.7.4...v1.7.5) (2026-08-07)


### Bug Fixes

* **connector:** finish the retirement sweep ([#158](https://github.com/chrischall/zola-mcp/issues/158)) ([1ee3bc3](https://github.com/chrischall/zola-mcp/commit/1ee3bc38ab22ad691ca3a29c78f0bd422b190a29))


### Refactor

* **connector:** retire the standalone Cloudflare Worker connector ([#155](https://github.com/chrischall/zola-mcp/issues/155)) ([647a18a](https://github.com/chrischall/zola-mcp/commit/647a18a3c246200d2b972fbbf14fc1299c2bdb79))

## [1.7.4](https://github.com/chrischall/zola-mcp/compare/v1.7.3...v1.7.4) (2026-08-06)


### Bug Fixes

* **deps:** move to @fetchproxy/server 2.0.0 for the v3 handshake ([#153](https://github.com/chrischall/zola-mcp/issues/153)) ([4fd9625](https://github.com/chrischall/zola-mcp/commit/4fd9625f18c9034c5fd098f5fbaaacd672ee83ae))

## [1.7.3](https://github.com/chrischall/zola-mcp/compare/v1.7.2...v1.7.3) (2026-08-01)


### Bug Fixes

* **registry:** retry the intermittent 403 and measure cash funds against their goal ([#144](https://github.com/chrischall/zola-mcp/issues/144)) ([016a557](https://github.com/chrischall/zola-mcp/commit/016a557e007623c1f2f9da45e3701ae3bef104a8))

## [1.7.2](https://github.com/chrischall/zola-mcp/compare/v1.7.1...v1.7.2) (2026-08-01)


### Documentation

* fix the skill tool count and document reconcile_registry in the manifest ([#142](https://github.com/chrischall/zola-mcp/issues/142)) ([3cf1de3](https://github.com/chrischall/zola-mcp/commit/3cf1de3e70e7dcd41805f8384e898c7d35b21eb6))

## [1.7.1](https://github.com/chrischall/zola-mcp/compare/v1.7.0...v1.7.1) (2026-08-01)


### Bug Fixes

* **registry:** assert reconcile reads the whole registry, and document the new tools ([#139](https://github.com/chrischall/zola-mcp/issues/139)) ([0d7d173](https://github.com/chrischall/zola-mcp/commit/0d7d173adfde24e9bad600dc43eb4a9d3c95afb1))

## [1.7.0](https://github.com/chrischall/zola-mcp/compare/v1.6.6...v1.7.0) (2026-08-01)


### Features

* **registry:** make registry reads work and expose per-item purchase state ([#135](https://github.com/chrischall/zola-mcp/issues/135)) ([81929dd](https://github.com/chrischall/zola-mcp/commit/81929ddb9fccdf68c45ca5770d9dc87accf34e74))

## [1.6.6](https://github.com/chrischall/zola-mcp/compare/v1.6.5...v1.6.6) (2026-07-30)


### Bug Fixes

* **deps:** bump @fetchproxy/* to 1.7.0 and @chrischall/mcp-utils to 0.14.0 ([#133](https://github.com/chrischall/zola-mcp/issues/133)) ([bc5232f](https://github.com/chrischall/zola-mcp/commit/bc5232f33a28c9b65a875fd1c86191ec4b6a4afc))

## [1.6.5](https://github.com/chrischall/zola-mcp/compare/v1.6.4...v1.6.5) (2026-07-27)


### Documentation

* restore the squash-merge-only fact dropped by the pointer rewrite ([#131](https://github.com/chrischall/zola-mcp/issues/131)) ([055952c](https://github.com/chrischall/zola-mcp/commit/055952cccf9d6d37dd04cf7b8de7b33bde4e243e))

## [1.6.4](https://github.com/chrischall/zola-mcp/compare/v1.6.3...v1.6.4) (2026-07-27)


### Bug Fixes

* **deps:** require @chrischall/mcp-connector &gt;=1.1.1 ([#126](https://github.com/chrischall/zola-mcp/issues/126)) ([f40652b](https://github.com/chrischall/zola-mcp/commit/f40652b011443a9d5e1a10a5d675aa941fc86f22))

## [1.6.3](https://github.com/chrischall/zola-mcp/compare/v1.6.2...v1.6.3) (2026-07-20)


### Bug Fixes

* **release:** publish again by disambiguating the skill path ([#117](https://github.com/chrischall/zola-mcp/issues/117)) ([9350a7f](https://github.com/chrischall/zola-mcp/commit/9350a7f826272a2020f650062c424dc90cf53464))

## [1.6.2](https://github.com/chrischall/zola-mcp/compare/v1.6.1...v1.6.2) (2026-07-19)


### Bug Fixes

* **deps:** move to workers-oauth-provider 0.8.x and mcp-connector 1.0.0 ([#111](https://github.com/chrischall/zola-mcp/issues/111)) ([d78e10f](https://github.com/chrischall/zola-mcp/commit/d78e10fe32a075de3b5b0907a8f13916593287bc))

## [1.6.1](https://github.com/chrischall/zola-mcp/compare/v1.6.0...v1.6.1) (2026-07-19)


### Bug Fixes

* **ci:** run the Workers test pool in CI ([#110](https://github.com/chrischall/zola-mcp/issues/110)) ([5d604fd](https://github.com/chrischall/zola-mcp/commit/5d604fd9e89e53d9a33a1a65da1cde7e9440af8e))


### Documentation

* replace duplicated fleet policy with a pointer ([#107](https://github.com/chrischall/zola-mcp/issues/107)) ([8c1bf8d](https://github.com/chrischall/zola-mcp/commit/8c1bf8de239534b3901a365a34aaf9986cc7e907))

## [1.6.0](https://github.com/chrischall/zola-mcp/compare/v1.5.0...v1.6.0) (2026-07-14)


### Features

* add hosted Cloudflare Worker connector ([#105](https://github.com/chrischall/zola-mcp/issues/105)) ([4fa00f6](https://github.com/chrischall/zola-mcp/commit/4fa00f6b2ea0ae45551d4da3b61de22010c6d0e9))

## [1.5.0](https://github.com/chrischall/zola-mcp/compare/v1.4.4...v1.5.0) (2026-07-13)


### Features

* **skill:** add zola api access skill ([#100](https://github.com/chrischall/zola-mcp/issues/100)) ([beb339d](https://github.com/chrischall/zola-mcp/commit/beb339dddc5998bd884403cabeef3d8238edb8da))


### Refactor

* **skill:** move root SKILL.md into skills/, point plugin.json at ./skills/ ([#103](https://github.com/chrischall/zola-mcp/issues/103)) ([5e586cb](https://github.com/chrischall/zola-mcp/commit/5e586cbc192768394199d1228701117df8d60c2c))


### Documentation

* document $WEDDING_ID in mobile-api-endpoints reference ([#104](https://github.com/chrischall/zola-mcp/issues/104)) ([764545b](https://github.com/chrischall/zola-mcp/commit/764545b9cdb9ddd33e260d5ab867fb86eda89b57))

## [1.4.4](https://github.com/chrischall/zola-mcp/compare/v1.4.3...v1.4.4) (2026-07-07)


### Bug Fixes

* bump @chrischall/mcp-utils to 0.12.0 ([#95](https://github.com/chrischall/zola-mcp/issues/95)) ([2eb1f39](https://github.com/chrischall/zola-mcp/commit/2eb1f39eff926a40543cd8242693e47c93cfd3a0))

## [1.4.3](https://github.com/chrischall/zola-mcp/compare/v1.4.2...v1.4.3) (2026-07-05)


### Documentation

* audit CLAUDE.md and add auto-review follow-up convention ([#82](https://github.com/chrischall/zola-mcp/issues/82)) ([f519bdb](https://github.com/chrischall/zola-mcp/commit/f519bdba33fa2ea68b00ee25f6c2e50baa883c14))
* bump pr-workflow marker to v2 ([#78](https://github.com/chrischall/zola-mcp/issues/78)) ([071fd0a](https://github.com/chrischall/zola-mcp/commit/071fd0aa65568a32ded904038f42f6765bedca14))
* fix .env.example to reference real auth flow, not nonexistent `npm run auth` ([#83](https://github.com/chrischall/zola-mcp/issues/83)) ([c4b1e38](https://github.com/chrischall/zola-mcp/commit/c4b1e38d2e38e60d036c765f89a4530a2221e22e))

## [1.4.2](https://github.com/chrischall/zola-mcp/compare/v1.4.1...v1.4.2) (2026-06-12)


### Bug Fixes

* bot PRs bypass the CI gate unconditionally (upstream curtaincall[#86](https://github.com/chrischall/zola-mcp/issues/86) review) ([#73](https://github.com/chrischall/zola-mcp/issues/73)) ([2d8f807](https://github.com/chrischall/zola-mcp/commit/2d8f8079e06ffd8d49072596efb8a75581f7b6fc))


### Documentation

* add MIT LICENSE file and README badges ([#70](https://github.com/chrischall/zola-mcp/issues/70)) ([608ebf7](https://github.com/chrischall/zola-mcp/commit/608ebf7e602cc4b0788b8e01244efe9196be69a4))
* cross-repo reusable review canary test ([#76](https://github.com/chrischall/zola-mcp/issues/76)) ([afd673a](https://github.com/chrischall/zola-mcp/commit/afd673a0a2eab6f3d8eecba64c36975704ec909a))

## [1.4.1](https://github.com/chrischall/zola-mcp/compare/v1.4.0...v1.4.1) (2026-06-09)


### Bug Fixes

* redact upstream body in session-refresh failure message ([#67](https://github.com/chrischall/zola-mcp/issues/67)) ([75036f4](https://github.com/chrischall/zola-mcp/commit/75036f4438d62f71019051efa0312651904cba65))


### Refactor

* adopt createAuthResolver and buildOptionalBody from mcp-utils 0.7.0 ([#69](https://github.com/chrischall/zola-mcp/issues/69)) ([dc2e445](https://github.com/chrischall/zola-mcp/commit/dc2e445d398e139efc2f7b4699ea9fced45dfce4))

## [1.4.0](https://github.com/chrischall/zola-mcp/compare/v1.3.2...v1.4.0) (2026-06-06)


### Features

* event-invitation assignment — `set_event_guests`, `invite_guest_to_event`, `remove_event_invitation` to control which guests are invited to which events; verified mobile-api `bulk/directory` read-modify-write that preserves other events' invitations and leaves RSVP untouched ([#60](https://github.com/chrischall/zola-mcp/pull/60))


### Bug Fixes

* `update_guest_address` no longer wipes a group's event invitations (it used a stale nested guest shape and blanked `event_invitations`; now uses the live flat shape + read-modify-write) ([#60](https://github.com/chrischall/zola-mcp/pull/60))


### Documentation

* correct release workflow (release-please, not Tag & Bump) ([#62](https://github.com/chrischall/zola-mcp/issues/62)) ([9625343](https://github.com/chrischall/zola-mcp/commit/96253430234fd6f7c6e3f8eb54e4de22c7948134))


### Dependencies

* bump `@chrischall/mcp-utils` → ^0.5.2, `@fetchproxy/{server,bootstrap}` → ^1.3.0, `vitest`/`@vitest/coverage-v8` → ^4.1.8, `@types/node` → ^25.9.2; declare `zod` ^4.4.3 as a direct dep; `npm audit` clean ([#60](https://github.com/chrischall/zola-mcp/pull/60))

## [1.3.2](https://github.com/chrischall/zola-mcp/compare/v1.3.1...v1.3.2) (2026-06-04)


### Bug Fixes

* adopt @fetchproxy/server 0.13.0 (bridge host failover + re-pairing) ([#57](https://github.com/chrischall/zola-mcp/issues/57)) ([57f19c5](https://github.com/chrischall/zola-mcp/commit/57f19c5a6bcede3eee9bc9df887dbdb823d9dd40))
* adopt @fetchproxy/server 1.0.0 + @chrischall/mcp-utils 0.5.0 ([#59](https://github.com/chrischall/zola-mcp/issues/59)) ([3227dbc](https://github.com/chrischall/zola-mcp/commit/3227dbc4daf7506443a5d52ab56ab9351d1c0b42))

## [1.3.1](https://github.com/chrischall/zola-mcp/compare/v1.3.0...v1.3.1) (2026-05-29)


### Bug Fixes

* **ci:** auto-merge arm guards ([#44](https://github.com/chrischall/zola-mcp/issues/44)) ([804097d](https://github.com/chrischall/zola-mcp/commit/804097d4f21ef40bc02999789b93bda80caaea7d))

## [1.3.0](https://github.com/chrischall/zola-mcp/compare/v1.2.3...v1.3.0) (2026-05-28)


### Features

* **deps:** bump @fetchproxy/bootstrap to 0.8.0 + surface SW-eviction hint ([#41](https://github.com/chrischall/zola-mcp/issues/41)) ([c9ad8a4](https://github.com/chrischall/zola-mcp/commit/c9ad8a4488ffd7ffede99d2a501cb10ab3a2d1ee))

## [1.2.3](https://github.com/chrischall/zola-mcp/compare/v1.2.2...v1.2.3) (2026-05-26)


### Bug Fixes

* **ci:** substitute repo name in publish workflow ([#37](https://github.com/chrischall/zola-mcp/issues/37)) ([adea018](https://github.com/chrischall/zola-mcp/commit/adea01884293488b9a0c1e2559fcd4739d9f1084))

## [1.2.2](https://github.com/chrischall/zola-mcp/compare/v1.2.1...v1.2.2) (2026-05-26)


### Documentation

* **claude:** warn against early PRs and call out first-party dep bumps ([#35](https://github.com/chrischall/zola-mcp/issues/35)) ([f112b12](https://github.com/chrischall/zola-mcp/commit/f112b12f781705d0e031a8cea5b4c21153ab775b))

## [1.2.1](https://github.com/chrischall/zola-mcp/compare/v1.2.0...v1.2.1) (2026-05-25)


### Bug Fixes

* **ci:** prevent labeled event from cancelling auto-review ([#32](https://github.com/chrischall/zola-mcp/issues/32)) ([28b9916](https://github.com/chrischall/zola-mcp/commit/28b99166263d150bb834a2dbca37d0d5cb06d706))

## [1.2.0](https://github.com/chrischall/zola-mcp/compare/v1.1.4...v1.2.0) (2026-05-24)


### Features

* add budget.ts with get_budget, list_budget_item_types, update_budget_item and tests ([6046fe5](https://github.com/chrischall/zola-mcp/commit/6046fe5e83ed5a9cbc1ef0a37a6b013280169aac))
* add client.getContext() to dynamically resolve account/registry IDs ([eb4a3fd](https://github.com/chrischall/zola-mcp/commit/eb4a3fdd29192247806144ddb1c9ca9076f15300))
* add events, RSVPs, gift tracker, and registry tools ([b6ab134](https://github.com/chrischall/zola-mcp/commit/b6ab134b65aa9a8160603820acbc50d628f614d8))
* add guests.ts with list_guests, add_guest, update_guest_address, remove_guest and tests ([f1fd2c4](https://github.com/chrischall/zola-mcp/commit/f1fd2c42f5ab6ed3957d58be1f080496c993a4e4))
* add inquiry tools (list_inquiries, get_inquiry_conversation, mark_inquiry_read) ([d80a272](https://github.com/chrischall/zola-mcp/commit/d80a272c8cc2404f94f7aee961f2f6c52f230330))
* add readOnlyHint/destructiveHint annotations to all 27 tools ([3fba33a](https://github.com/chrischall/zola-mcp/commit/3fba33a59418439e9b9d18ef93fe648111dd15ea))
* add requestMarketplace() to ZolaClient for marketplace API ([227db76](https://github.com/chrischall/zola-mcp/commit/227db76b70b97eda0f7d89d85a9a27d39fc63d90))
* add requestMobile() to ZolaClient for mobile-api.zola.com ([037c8dc](https://github.com/chrischall/zola-mcp/commit/037c8dc2bb048a404cb72cea06408240ed1d9ae2))
* add seating tools (list_seating_charts, get_seating_chart, list_unseated_guests, assign_seat) ([958412a](https://github.com/chrischall/zola-mcp/commit/958412a2f830d0071899497957014b62e58c4c14))
* add seating tools (list_seating_charts, get_seating_chart, list_unseated_guests, assign_seat) ([42d8db7](https://github.com/chrischall/zola-mcp/commit/42d8db7d9f645f8b14fdaf189bc0f1a7f37e33c4))
* add setup-auth.sh script for one-time token capture via mitmproxy ([79be4b5](https://github.com/chrischall/zola-mcp/commit/79be4b5bbe96e37fda61504599e4aa1b8e63ae9f))
* add update_event tool (captured PUT /v3/websites/events/{id}) ([062cff6](https://github.com/chrischall/zola-mcp/commit/062cff6bbac2c208e8520642916bc669f30ca5bd))
* add wedding dashboard, vendor search, storefront details, and favorites tools ([dda9930](https://github.com/chrischall/zola-mcp/commit/dda9930e78d272ad8293e517616912553086cdd7))
* add_vendor tool ([3ac4fe6](https://github.com/chrischall/zola-mcp/commit/3ac4fe6125e3650c6c92208b8c5d852c8586d10d))
* address phase 2 post-merge review notes ([45a0ea1](https://github.com/chrischall/zola-mcp/commit/45a0ea16b14d9e5d301999a76b8a7f5ccb4adcab))
* **client:** expose wedding_id in UserContext ([61419b5](https://github.com/chrischall/zola-mcp/commit/61419b5a657320ec645664eb9b72f554ce396dcc))
* defend website customization updates against Zola partial-update wipe ([c96d010](https://github.com/chrischall/zola-mcp/commit/c96d0105c05188d3eb89a7ea47037ad1486f7839))
* **deploy:** registry listings for MCP Registry, Claude plugins, ClawHub, PulseMCP, mcpservers.org ([96f89a6](https://github.com/chrischall/zola-mcp/commit/96f89a6ccf75080c7efe3fd55de0dcffa7c140e0))
* implement correct CSRF double-submit pattern for POST/PUT/DELETE requests ([9ed3f97](https://github.com/chrischall/zola-mcp/commit/9ed3f9754a9997edbe59e72e2ea9b354d0526c87))
* list_vendors and search_vendors tools ([998e0d7](https://github.com/chrischall/zola-mcp/commit/998e0d7e6712ec1976aef40c4973695f74fad636))
* MCP server entrypoint ([e742118](https://github.com/chrischall/zola-mcp/commit/e742118f565bffd0e67e0d90a0856df11225d8cd))
* migrate budget tools from web API to mobile API (fixes update_budget_item 500 error) ([615c1a2](https://github.com/chrischall/zola-mcp/commit/615c1a299b8ab6288bf2ab057ed6c2f2d2146914))
* migrate guests to mobile API, remove web API entirely ([b0f9260](https://github.com/chrischall/zola-mcp/commit/b0f92603f41863eb11e907f96db4d5560ad469dc))
* migrate vendors from web marketplace API to mobile API ([737d26c](https://github.com/chrischall/zola-mcp/commit/737d26c30f462363eae3f8a95c8b922237485308))
* optional @fetchproxy/bootstrap fallback for auth ([b50319b](https://github.com/chrischall/zola-mcp/commit/b50319b08c627a501647915ba4a7cf3a19b0044c))
* optional @fetchproxy/bootstrap fallback for auth ([5959b3e](https://github.com/chrischall/zola-mcp/commit/5959b3e3cd925612ca49cbcc4b9ed47c1aba0f1e))
* register phase 2 website tools in MCP server ([c080f57](https://github.com/chrischall/zola-mcp/commit/c080f57da673282a086a2c67cebbb318822470e2))
* register website content tools in MCP server ([cbf69c5](https://github.com/chrischall/zola-mcp/commit/cbf69c5788ae5566a832d97161cf73bb2eaf4ef4))
* register website tools in MCP server ([e7aaad7](https://github.com/chrischall/zola-mcp/commit/e7aaad7e4da8112a0beb8e112a7b3a3a79bd4faf))
* **registry:** add registry item CRUD and product search tools ([1759156](https://github.com/chrischall/zola-mcp/commit/1759156249373e46eaa5ac3a1612cf4c59651624))
* rename all tools with zola_ prefix for namespace clarity ([b8a479f](https://github.com/chrischall/zola-mcp/commit/b8a479f99556a309a7bb6115c82a0ee88031c3a1))
* replace mitmproxy/iOS auth with browser-based capture ([d29c613](https://github.com/chrischall/zola-mcp/commit/d29c613c4483501d8aa2cea7035988f3d56bbd8d))
* unify auth via mobile API refresh endpoint ([9b0d7af](https://github.com/chrischall/zola-mcp/commit/9b0d7af11e0cdf56c01673fa3cf92b03370af121))
* update_vendor and remove_vendor tools ([d695a2a](https://github.com/chrischall/zola-mcp/commit/d695a2ae828c99db7979639905a763300f11a77f))
* **website:** add FAQ CRUD tools with cached page-id lookup ([2ab0352](https://github.com/chrischall/zola-mcp/commit/2ab035245ae0544dc4f3b5db33b79d7d836cff8f))
* **website:** add get_wedding_settings and update_wedding_settings ([3201533](https://github.com/chrischall/zola-mcp/commit/32015338ff8a91855d6277dc9011473aeaa1b2e3))
* **website:** add home section CRUD tools ([5dba242](https://github.com/chrischall/zola-mcp/commit/5dba2422e45e9c94575c8c7b307be8e3da7caf57))
* **website:** add list_pages tool ([ceacc88](https://github.com/chrischall/zola-mcp/commit/ceacc883424b5f13bd38a5d24788385156cf7167))
* **website:** add POI CRUD tools for Things-to-Do page ([6562db3](https://github.com/chrischall/zola-mcp/commit/6562db34b75b78caf3bafb9e75356666db8ff057))
* **website:** add set_page_hidden and reorder_pages tools ([c27e5ca](https://github.com/chrischall/zola-mcp/commit/c27e5ca378653e08f73611bfea126b46b7e16d14))
* **website:** add theme and design customization tools ([beaf63f](https://github.com/chrischall/zola-mcp/commit/beaf63f1f6aa3b297c5bb863dce611dcfe86c2e9))
* **website:** add travel item CRUD tools ([5e161d1](https://github.com/chrischall/zola-mcp/commit/5e161d1cd88c27fd38d6127ceb43c2e84632e339))
* **website:** add update_page tool ([9ef52ea](https://github.com/chrischall/zola-mcp/commit/9ef52ea5d37ab38a73afac2df1647566322540c8))
* **website:** extend PageType union to include TRAVEL ([14d9bac](https://github.com/chrischall/zola-mcp/commit/14d9bac270253b92a4c1bf81bd7d0ec8a284c899))
* wire registerBudgetTools into index.ts ([77fbaef](https://github.com/chrischall/zola-mcp/commit/77fbaef0f79016da26bb7176b4cbbc7bc54f8163))
* wire registerGuestTools into index.ts ([5c65d79](https://github.com/chrischall/zola-mcp/commit/5c65d793a1f6b0ffc8e8efebc50960476073f1b5))
* wire registerInquiryTools into MCP server ([583a004](https://github.com/chrischall/zola-mcp/commit/583a004dd8bd0a4229b309beb2f25d50b84548ba))
* wire registerSeatingTools into MCP server ([05a9501](https://github.com/chrischall/zola-mcp/commit/05a9501c732e88d5981abe1ce86743b3cc86ba1f))
* wire vendor tools into MCP server ([cbc491d](https://github.com/chrischall/zola-mcp/commit/cbc491d895e86a9fbbca371d8fc0229dcc5ce147))
* ZolaClient with cookie-based auth and best-effort session refresh ([e9cac40](https://github.com/chrischall/zola-mcp/commit/e9cac4007fb5adaf1b916ed969278c837fa6e160))


### Bug Fixes

* add user-agent header to WAF bypass, migrate to registerTool ([0b9cbba](https://github.com/chrischall/zola-mcp/commit/0b9cbba168cb0fec5444e25b8066e1b1a50e7739))
* add x-zola-session-id header required by CloudFront WAF ([7f31188](https://github.com/chrischall/zola-mcp/commit/7f311880c0dec658a6694d98a92d62287d106e9b))
* address phase 2 pre-merge review notes ([42d671c](https://github.com/chrischall/zola-mcp/commit/42d671c2e60949736784318202daaf41c82c89f1))
* align doMobileRequest with doRequest patterns (null return, error format, JWT guard) ([f47ca0d](https://github.com/chrischall/zola-mcp/commit/f47ca0d724f3d7f9fed2420d2f98e268a1c5c540))
* align manifest env reference with user_config key ([9467250](https://github.com/chrischall/zola-mcp/commit/946725088f3a4e6072af4de53a8d4e02003d1f7a))
* **bundle:** add createRequire shim so ws works in ESM bundle ([5a3f5f2](https://github.com/chrischall/zola-mcp/commit/5a3f5f2928ab84b1724f2a5e1cdf5254a619b18f))
* **bundle:** add createRequire shim so ws works in ESM bundle ([29563d9](https://github.com/chrischall/zola-mcp/commit/29563d972b545ff3eaa29ac500a15811da446ab0))
* clarify list_vendors description; test eventDate conversion in addVendor ([81967ea](https://github.com/chrischall/zola-mcp/commit/81967ea95451cc6a4706104010bb0e19b6319117))
* clarify payments intent and include note in update confirmation message ([c2c2bf2](https://github.com/chrischall/zola-mcp/commit/c2c2bf2c1254b4116c1d199a4349e7cab8cb99a2))
* **client:** silence dotenv v17 stdout banner (breaks JSON-RPC over stdio) ([8e65582](https://github.com/chrischall/zola-mcp/commit/8e65582f194e37fd7cf3243f153ad9f75859089b))
* **deploy:** shorten server.json description to ≤100 chars for MCP Registry ([470839a](https://github.com/chrischall/zola-mcp/commit/470839a72fd6e864ec1d98a20ea2c828a6cc08de))
* document CHILD relationship_type as Zola API term for non-primary household member ([403ddb3](https://github.com/chrischall/zola-mcp/commit/403ddb308ae4815cf189a90571d11bcb0a8ba004))
* **env:** also reject literal "undefined"/"null" in readVar ([60e4249](https://github.com/chrischall/zola-mcp/commit/60e4249fe5d12484dd0953401f9446b03892a6ab))
* **env:** treat blank/whitespace/placeholder env vars as unset ([9c48c98](https://github.com/chrischall/zola-mcp/commit/9c48c9896e14b6039771c7f2e6f54970d1247107))
* inquiry API field renamed from 'inquiries' to 'inquiry_summaries' ([ef2be89](https://github.com/chrischall/zola-mcp/commit/ef2be8956308eed1d1e817ae8359441c1a5c832c))
* restore refactor changes that were lost during the main merge ([f2d1b77](https://github.com/chrischall/zola-mcp/commit/f2d1b779d6b07f0846dfb9c22dd25d18e0e41546))
* restore server name to 'zola-mcp' ([58e11f3](https://github.com/chrischall/zola-mcp/commit/58e11f3ce592cf805f72d903e46a039139ef6988))
* revert tool prefix, change MCP server name to 'Zola' ([907888a](https://github.com/chrischall/zola-mcp/commit/907888a1f90b4a933d052dd002e22a6a71a0c798))
* separate auth/rate retry flags; document Node &gt;=20.6.0 requirement ([b661eaa](https://github.com/chrischall/zola-mcp/commit/b661eaad45dbce77c7bf8b0136c9e165114d7eaf))
* strengthen decodeJwtExp validation and document parseCookies fallback ([38b9c65](https://github.com/chrischall/zola-mcp/commit/38b9c6559655111b721bc927acce47e7e2c5b114))
* **website:** populate page-id cache for all 3 types in one fetch ([4afbe0d](https://github.com/chrischall/zola-mcp/commit/4afbe0da24f183bbdf586df97566233c12dc4d1a))


### Refactor

* complete mobile API migration, code cleanup, shared types ([8218bfe](https://github.com/chrischall/zola-mcp/commit/8218bfe0b80279a9a89c4722c2e75bfe5aa2e18d))
* consolidate remove-entity logic into shared helper ([dfab7d3](https://github.com/chrischall/zola-mcp/commit/dfab7d3426680c3f5201ccf8f4289be18416f126))
* extract shared MOCK_CTX and setupClientMocks to tests/_fixtures.ts ([69021a4](https://github.com/chrischall/zola-mcp/commit/69021a48ee79652939e068c37dd049095249ffa0))
* extract shared tool types and jsonResult/pickDefined helpers ([0b8f6e2](https://github.com/chrischall/zola-mcp/commit/0b8f6e2b9955e945937404c302a2e238ca4ec8ff))


### Documentation

* add Acknowledgement of Terms section to README ([#26](https://github.com/chrischall/zola-mcp/issues/26)) ([6ea33ee](https://github.com/chrischall/zola-mcp/commit/6ea33ee5b1cae95b34c247bdfe00760390117708))
* add capture plan for write endpoints (vendors, guests, events, registry, inquiry reply) ([680ea48](https://github.com/chrischall/zola-mcp/commit/680ea48ff187927013949b4bfbbc2067f905acb8))
* add implementation plans and lockfile ([f5613e1](https://github.com/chrischall/zola-mcp/commit/f5613e1e07b7b9fe685d3755f5baf496f3116010))
* add MCPB and npm install options to README ([efd6b64](https://github.com/chrischall/zola-mcp/commit/efd6b6466466df7e955f448afc8dd43d33b81862))
* add MCPB build and release instructions to README ([51f4f70](https://github.com/chrischall/zola-mcp/commit/51f4f70545c430fac26989d1d52961a083218353))
* add mobile API catalog and inquiries design spec ([b432677](https://github.com/chrischall/zola-mcp/commit/b43267770a439d90dbbafd59557de9772c9ac5c6))
* add phase 2 implementation plan (travel, theme, registry items) ([f02258d](https://github.com/chrischall/zola-mcp/commit/f02258d589fc4c2f0a712aeaa0ff6f0385f46510))
* add website editing design ([c28e451](https://github.com/chrischall/zola-mcp/commit/c28e4517ac91398ad08ccfa13e5d1680eea0bc1c))
* add website editing implementation plan ([f203a39](https://github.com/chrischall/zola-mcp/commit/f203a393b05fc82522bcee740ede8fdb07fd51b2))
* canonical auto-merge guidance ([#27](https://github.com/chrischall/zola-mcp/issues/27)) ([6bbd829](https://github.com/chrischall/zola-mcp/commit/6bbd829eee169efca6a78ce60cd40b3a059f31b9))
* **claude-md:** call out 100-char limit on server.json description ([5d8a707](https://github.com/chrischall/zola-mcp/commit/5d8a70777fdce6bc8854ec01e87ca29bb70b1528))
* **claude-md:** call out 100-char limit on server.json description ([06022ed](https://github.com/chrischall/zola-mcp/commit/06022ed08402d000b8f74a70de490150f64ba6e3))
* **CLAUDE.md:** drop hardcoded fetchproxy 0.3.0 version refs ([60efb8a](https://github.com/chrischall/zola-mcp/commit/60efb8a8e580f7995dd743ade448a5addd5dba86))
* **CLAUDE.md:** drop hardcoded fetchproxy 0.3.0 version refs ([563db09](https://github.com/chrischall/zola-mcp/commit/563db093a5048772b3923b4ec8bb9a42c6939261))
* correct release-please PR handling in merge guidance ([#28](https://github.com/chrischall/zola-mcp/issues/28)) ([5640aaf](https://github.com/chrischall/zola-mcp/commit/5640aaf218008b23d6a52ade50af13bb0d7d7a19))
* ensure CLAUDE.md is current and complete ([85eaf1d](https://github.com/chrischall/zola-mcp/commit/85eaf1d06b4150a5164913a1bfe84d04e65e3767))
* ensure CLAUDE.md is current and complete ([d398a44](https://github.com/chrischall/zola-mcp/commit/d398a446a0a951625ca52f04075ec74887a7c55b))
* update missing-features after second capture session ([2d2f9e7](https://github.com/chrischall/zola-mcp/commit/2d2f9e735f24adf67adf1140af2669bde44eed58))
* vendors domain design spec ([75208d2](https://github.com/chrischall/zola-mcp/commit/75208d2a2ebaf76dd8b94c886e3b369beaaec0f6))
* vendors implementation plan ([680fc19](https://github.com/chrischall/zola-mcp/commit/680fc198c9200cb0ebe5ac556d6d5387789ff7e7))

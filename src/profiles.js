// Facilities number, facade family, wall, trim, roof, bay pitch in metres.
// Read against Caltech's exterior photos. These are artistic sRGB matches.
const schedule = `
001 gym d8d3c7 e5e1dc 907f71 5
003 gym e9e0d1 f5f0df b6ad9d 4
005 plant b4a891 776e64 969390 6
006 ledge cbbda7 f4ebd9 b9b09f 4
007 timber e8c7a3 744f3f a4775f 3
008 strip d4cca8 e3dbc2 b7ac91 2
009 cottage d4c3ae 80604e 946b51 3
010 arcade dec7a2 c6ab84 a45739 4
011 cottage eee2d1 41645e 727b77 3
014 bechtel e4e0d8 766e69 b9b6aa 3.5
015 portal dabc8f 847052 736354 3
016 prism 8fa7af aeb4b3 b4b6b5 1.55
017 copper a14c42 743527 92685e 4.8
018 bronze 7e604b c5bc99 9b978d 1.55
019 fins bcc9d0 e9eef0 c5c6bd 1.8
020 blades 99876e 79614f 8d7c68 3.8
021 ledge cbb595 e3c89f b09d80 5.4
022 plant 625c5a c4ac91 7f7b75 4
023 arcade cdbc96 a89368 bbaa93 3.6
024 stone e7e4d9 b9b3a4 c5beb2 4
025 portal efe8d9 cfbfa6 b8aa95 4.4
026 ribs bfb6ab e2ddd6 b3afa5 2.2
027 stone e8e3d8 d6c6aa c4b8ac 3
027A arcade eddfc1 c1b89c bcb8ac 3.1
028 stone e5d4b0 c0aa86 bcada3 3.8
029 portal cebb98 bba782 bbb2a1 5.1
030 portal f0e6d9 a29075 b0a499 3.8
030A plant c0bbae 7a7464 9d9792 3
031 classical f1ede2 d0c7b5 bcae98 3.7
032 tower fff6e2 fffaf2 c2baa9 1.7
033E classical e8ddc8 cdb896 a49180 4
033W classical ddcbb4 b59f88 bba997 4
034 arcade f1dfbe beae91 bbab97 3.6
035 plant a59c88 87806f 999490 4
036 quantum ebd7b9 d4a96e c0b19f 2.3
037 stone e1dac8 c3b9a1 b5a695 3.7
038 ribs c9b797 e3d7bd aaa193 3.3
039 cottage f1d68c 585950 926647 3
040 portal dbcab0 a09273 bc9c7a 4
041 ribs d0c4a0 e2d4bf b3aaa2 3
042 cottage e3d2b1 f4ece3 a86340 3
043 terrace b59b86 c5ad9a b07f62 3.2
044 ribs d1c4b0 efe7cb bfb298 3.5
045 portal d7c9ac b59773 bcb3a9 4
046 stone d3c4a8 c7b694 b0a294 3.5
047 ledge d8cdb9 bdab92 bbb09b 2.6
049 plant d1c5ac c6b696 b4aa98 6
050 ribs eadfca c9bda2 bcb2a4 3.2
051 storefront f2f1ed 393f40 d9d5ce 3.4
052 dining b79476 755543 b45f45 4.2
053 dorm d5c4aa 7c624d ab593c 3.7
054 dorm e5d5ba ae8263 a35b38 3.4
055 dorm cfba92 725742 9e5433 3.8
057 cloister f7eee3 d3c6ad ac6343 3.45
058 portalhouse f2e4cd c7a88b 985635 3.25
059 portalhouse efe1ca b29c7b a45839 3.2
060 balcony f0e9dc 896b51 954930 3.5
061 cloister eee9db c8b595 b26546 4.6
063 timber a35544 e9e6d4 62504a 3
064 cottage ebdcc7 88553a 984731 3.4
065 cottage e9d9a8 455440 755f4f 3.1
066 garage d8cdb8 b1a58e 928d85 6.1
066B plant a8a9a1 9d947b a1a198 4
067 cottage f2eedf 415c58 54665c 3.2
069 plant c5b9a7 aaa298 b3b4aa 6
070 cottage e5cdb4 956650 ac6347 3
071 cottage e6eada 446655 655948 3
071A cottage d7c5ac 81604c 8d7568 3
072 arcade e3dccd f7f4e7 bbb3aa 3.1
074 institute e7cca3 c69760 a58268 3.4
075 ledge bdab89 786041 8d826c 3.5
076 mall bfb293 d6c6a8 938d7f 4
077 mall d5c3a3 e7d8bd adab9e 4
078 ribs e9e3d7 e8dec4 b5ad9e 2.8
079 strip b9aa99 dbd0bc b0aba3 3
080 prism 939b9a ced4d3 a4a2a1 1.75
081 ribs dddbd2 a69e8d afafa6 2.3
082 plant acaa9d 7a8375 a9a69a 4
083 strip d4b483 78513a a69a8b 3.4
084 strip d9caac c6b9a0 a69a91 3
085 strip c2ad96 938674 ad9b8c 3
086 ribs d3c7ae ece1c9 c3b9a8 3.2
088 stone d6cdbb cac2b1 aea799 2.9
089 stone e1d8c2 958b72 ada18f 3.5
090 cottage e4dbc3 345346 746455 3.5
090A cottage dfccaa 766157 817367 3.2
091 round f2ead8 eee6d9 f2f1ed 4
093 portal e8decc c6b6a4 b8afa6 3.7
094 cottage e6e5da 3a3b34 87624a 3.3
095 ledge b5a48c 8d7463 938174 4
096 broad e8e9e6 b4b3ad b3b2ac 3.65
096C storefront dacfb7 acc1c1 c7bfab 1.6
096R plant d8cbb9 c2b5a5 a3a098 5
097 cottage e8e8d9 5b6548 6e6b62 3.3
098 cottage d1bca3 88725b 956451 3
099 avery e5dfcf 928165 9b6946 3.8
121 cottage e2d5be 545e58 865c46 3.2
122 timber 926c51 594139 5d5046 3.4
123 garage c3a78d 977855 938e85 5
124 garage bcbab4 8b8c88 9b9994 6
127 storefront e4d8c0 9a7954 b5aea3 2.7
128 cottage d6c9b0 414e44 636b62 3
133 strip cdbfa2 789284 938c82 2.8
135 plant beb2a2 82765c 8a8976 4
139 cottage e9d8bc 786d56 8b674d 3.1
143 quantum dccab1 b2a289 cabaad 3.6
220 cottage ebe2d4 59694c 9a644d 3.5
221 cottage e5d7c3 745b50 8e5d46 3
270 plant afad9f 726955 9d9282 4
273 plant bcb8ac 938873 a4a199 4
274 plant ccc4b4 929183 999493 4
275 plant b2b7b5 87837f a9aaa4 4
276 plant 958c7e 726556 8d887f 4
281 cottage d1c0a4 956045 8d6743 3
282 cottage d4c1a0 8a6f54 a26648 3
290 strip cbb096 893e27 aa8e77 4
303 cottage d4b79c 65594f 955c49 3.2
304 cottage d9c2a5 757569 975b4c 3.3
305 cottage f1e7ca 745e4b 9b9a8b 3.1
306 cottage e4d8c4 6e645b 86543d 3.5
308 strip dbd0b9 b5ad9e a8a195 2
375 cottage cfb398 504a47 a56a41 3.4
376 cottage ead9c5 54473f a66b4a 3.1
377 cottage d2b389 58483c 856040 3.2
383 cottage f1ddc3 824d3c a55235 3.7
390 cottage e3ba70 654d43 804e39 3
432 cottage d2bc99 423b33 8b6840 3.1
433 cottage f5e2ca 6b635c 985f47 3.4
434 cottage d9ccba 696356 905135 3.1
400 cottage bca686 a48b6d 906047 3
`
export const profiles = Object.fromEntries(
  schedule
    .trim()
    .split('\n')
    .map((line) => {
      const [code, style, wall, trim, roof, pitch] = line.split(' ')
      return [
        code,
        {
          style,
          wall: '#' + wall,
          trim: '#' + trim,
          roof: '#' + roof,
          pitch: +pitch,
          pitched:
            /cottage|timber|house|dorm|balcony|cloister|avery|dining/.test(
              style,
            ),
        },
      ]
    }),
)

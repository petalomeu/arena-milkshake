'use strict';

// Offsets and lengths in seconds for the Portuguese voice banks.
const championVoiceCatalog = [
  {"file":"arena-voice-0.ogg","lines":{"entry":[0,2.69219],"taunt":[2.77219,3.35406],"victory":[6.20625,2.57719],"defeat":[8.86344,2.58375],"fatigue":[11.52719,2.23594]}},
  {"file":"arena-voice-1.ogg","lines":{"entry":[0,2.15813],"taunt":[2.23813,2.73219],"victory":[5.05031,2.24406],"defeat":[7.37437,2.00969],"fatigue":[9.46406,2.2925]}},
  {"file":"arena-voice-2.ogg","lines":{"entry":[0,2.208],"taunt":[2.288,2.057],"victory":[4.425,2.14506],"defeat":[6.65006,2.36056],"fatigue":[9.09062,2.012]}},
  {"file":"arena-voice-3.ogg","lines":{"entry":[0,1.96],"taunt":[2.04,2.05756],"victory":[4.17756,2.09256],"defeat":[6.35013,1.825],"fatigue":[8.25512,2.28256]}},
  {"file":"arena-voice-4.ogg","lines":{"entry":[0,2.37062],"taunt":[2.45063,2.63375],"victory":[5.16437,2.53463],"defeat":[7.779,2.64487],"fatigue":[10.50388,2.45763]}},
  {"file":"arena-voice-5.ogg","lines":{"entry":[0,1.946],"taunt":[2.026,2.0175],"victory":[4.1235,1.95556],"defeat":[6.15906,1.52894],"fatigue":[7.768,1.79713]}},
  {"file":"arena-voice-6.ogg","lines":{"entry":[0,2.769],"taunt":[2.849,2.56856],"victory":[5.49756,2.39994],"defeat":[7.9775,2.19281],"fatigue":[10.25031,2.76238]}},
  {"file":"arena-voice-7.ogg","lines":{"entry":[0,2.4395],"taunt":[2.5195,2.397],"victory":[4.9965,2.5895],"defeat":[7.666,2.164],"fatigue":[9.91,1.979]}},
  {"file":"arena-voice-8.ogg","lines":{"entry":[0,3.2825],"taunt":[3.3625,2.8425],"victory":[6.285,2.965],"defeat":[9.33,3.43],"fatigue":[12.84,2.915]}},
  {"file":"arena-voice-9.ogg","lines":{"entry":[0,2.90719],"taunt":[2.98719,3.09512],"victory":[6.16231,2.77781],"defeat":[9.02013,2.70344],"fatigue":[11.80356,2.66181]}},
  {"file":"arena-voice-10.ogg","lines":{"entry":[0,2.36781],"taunt":[2.44781,3.03031],"victory":[5.55813,2.21687],"defeat":[7.855,2.66219],"fatigue":[10.59719,2.21406]}},
  {"file":"arena-voice-11.ogg","lines":{"entry":[0,2.08769],"taunt":[2.16769,1.90075],"victory":[4.14844,1.88213],"defeat":[6.11056,1.68087],"fatigue":[7.87144,1.96162]}},
  {"file":"arena-voice-12.ogg","lines":{"entry":[0,2.51675],"taunt":[2.59675,2.33825],"victory":[5.015,2.42],"defeat":[7.515,1.90225],"fatigue":[9.49725,1.9715]}},
  {"file":"arena-voice-13.ogg","lines":{"entry":[0,2.47375],"taunt":[2.55375,2.10525],"victory":[4.739,2.48275],"defeat":[7.30175,1.9835],"fatigue":[9.36525,2.177]}},
  {"file":"arena-voice-14.ogg","lines":{"entry":[0,2.71687],"taunt":[2.79688,2.73563],"victory":[5.6125,2.01313],"defeat":[7.70563,2.31375],"fatigue":[10.09938,2.9825]}},
  {"file":"arena-voice-15.ogg","lines":{"entry":[0,2.44925],"taunt":[2.52925,2.35175],"victory":[4.961,2.425],"defeat":[7.466,2.19075],"fatigue":[9.73675,2.13225]}},
  {"file":"arena-voice-rivals.ogg","lines":{"0:14":[0,3.202],"1:14":[3.202,3.211],"2:11":[6.413,4.741],"3:12":[11.154,3.407],"4:8":[14.561,4.696],"5:15":[19.257,2.259],"6:9":[21.516,3.91],"7:10":[25.426,3.669],"10:12":[29.095,3.127],"13:14":[32.222,3.158]}}
];

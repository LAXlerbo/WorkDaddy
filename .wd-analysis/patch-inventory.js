'use strict';
// 已交付补丁的不可删除基线。新增补丁直接登记到 theme-patches.js，不需要改这里；
// 只有明确决定移除某个既有补丁时，才同步删掉本表（review 会看到）。
const REQUIRED_PATCH_IDS = Object.freeze(`patch-03 patch-04 patch-05 patch-06 patch-07 patch-08 patch-09 patch-10
patch-11 patch-12 patch-13 patch-14 patch-15 patch-16 patch-17 patch-18 patch-19 patch-20 patch-21 patch-22
patch-23 patch-24 patch-25 patch-26 patch-27 patch-28 patch-29 patch-30 patch-31 patch-32 patch-33 patch-34
patch-35 patch-36 patch-37 patch-38 patch-40 patch-42 patch-43 patch-44 patch-45 patch-46 patch-47 patch-48
patch-49 patch-50 patch-51 patch-52 patch-53 patch-54 patch-55 patch-56 patch-57 patch-59 patch-60 patch-58
patch-61 patch-62 patch-63 patch-64 patch-65 patch-66 patch-67 patch-68 patch-69 patch-70 patch-71 patch-72
patch-74 patch-75 patch-76 patch-77 patch-78 patch-79 patch-80 patch-81 patch-83 patch-84 patch-85 patch-86
patch-87 patch-88 patch-89 patch-90 patch-91 patch-92 patch-93 patch-94 patch-95 patch-96 patch-97 patch-98
patch-99 patch-100 patch-101 patch-102 patch-103 patch-104 patch-105 patch-106 patch-107 patch-108 patch-109
patch-110 patch-111 patch-112 patch-113 patch-114`.split(/\s+/));

function checkPatchInventory(patches) {
  if (!Array.isArray(patches)) return { ok: false, reason: 'not-array' };
  const ids = patches.map(p => p && p.id);
  const seen = new Set();
  const duplicates = [];
  const malformed = [];
  ids.forEach((id, i) => {
    if (typeof id !== 'string' || !/^patch-\d+$/.test(id)) malformed.push(String(i));
    else if (seen.has(id)) duplicates.push(id);
    else seen.add(id);
  });
  const missing = REQUIRED_PATCH_IDS.filter(id => !seen.has(id));
  return { ok: missing.length === 0 && duplicates.length === 0 && malformed.length === 0,
    count: patches.length, missing, duplicates, malformed };
}

module.exports = { REQUIRED_PATCH_IDS, checkPatchInventory };

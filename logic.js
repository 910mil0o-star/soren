/* Story rules, kept apart from the screen so they can be tested on their own. */

// True when the player's flags satisfy a choice or check
function meets(rule, flags) {
  if (rule.needs && !rule.needs.every((f) => flags.includes(f))) return false;
  if (rule.not && rule.not.some((f) => flags.includes(f))) return false;
  if (rule.count && rule.count.filter((f) => flags.includes(f)).length < rule.min) return false;
  return true;
}

function addUnique(flags, list) {
  const added = (list || []).filter((f) => !flags.includes(f));
  flags.push(...added);
  return added;
}

// Follows scenes that have no dialogue (pure decision points)
function resolveScene(story, id, flags) {
  let scene = story[id];
  while (scene && !scene.lines) {
    id = scene.check.find((rule) => meets(rule, flags)).go;
    scene = story[id];
  }
  return id;
}

// Where to go after the last line of a scene without choices
function followingScene(scene, flags) {
  if (scene.check) return scene.check.find((rule) => meets(rule, flags)).go;
  return scene.next || null;
}

if (typeof module !== "undefined") module.exports = { meets, addUnique, resolveScene, followingScene };

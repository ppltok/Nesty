#!/bin/bash
# Regenerate postpartum images in the new style:
#   - Real-life lifestyle moments (Babylist-style warmth, not stock-photo)
#   - Each milestone-specific (week 4 = first social smile, week 7 = cooing, etc.)
#   - NO lavender sprigs (rotated anchors: cream knit, wood, swaddle, parent's chest)
#   - Israeli-mom-friendly, brand palette via lighting and tones
#
# Replaces post-1.png through post-12.png in /weekly/. Backups in /weekly-old-postpartum/.

set -u
SCRIPT="/Users/tomargov/Library/Application Support/Claude/local-agent-mode-sessions/46d03785-f242-4837-8347-45871fd74874/5dad2d73-9ad6-42bd-b7f1-20bda777eff4/local_3f878467-7d14-48a7-891e-c28e34c05f29/outputs/openai-image-gen/scripts/generate.py"
OUT_DIR="/Users/tomargov/Projects/Babu Media/Nesty/nesty-web/public/email-assets/weekly"
TMP_DIR="/tmp/nesty-img-gen-pp-v2"
LOG="$OUT_DIR/_postpartum-v2.log"
PACE_SEC=14
MAX_RETRY=4
mkdir -p "$OUT_DIR" "$TMP_DIR"
: > "$LOG"

COMMON="square 1:1, warm natural daylight from a window, soft-focus editorial parenting magazine aesthetic, candid intimate joyful moment, modern Israeli home interior in soft out-of-focus background, brand palette comes through in lighting and tones (cream, soft lavender, rose-pink). NO lavender sprigs, NO posed-on-blanket cliche, NO text, NO watermarks, NO logos. The baby is the subject, the moment is real."

# week | scene description (anchor varies per week)
PROMPTS=(
  "1|A peaceful sleeping newborn baby (about 1 week old) snuggled close on a parent's chest, only the parent's collarbone, shoulder and hand visible (no face), the baby wrapped in a simple cream cotton swaddle, eyes closed, tiny fist near the baby's cheek, intimate skin-to-skin moment"
  "2|A tiny 2-week-old baby lying on their back on a soft warm wooden surface (changing table), looking up softly with sleepy alert eyes beginning to make eye contact, wearing a cream cotton onesie, a parent's hand gently resting near the baby"
  "3|A 3-week-old baby during gentle tummy time on a soft cream knit blanket, attempting to lift their tiny head, alert curious expression, mom's hand softly steadying the baby's back, supportive bonding moment"
  "4|A 4-week-old Israeli baby giving an enormous genuine first social smile — eyes crinkled, gums showing, pure joy. The baby is held softly against a parent's chest (only parent's shoulder and hand visible, no face), wearing a simple cream cotton onesie. Candid screenshot-worthy first-smile moment"
  "5|A 5-week-old baby lying on a cream cotton swaddle, alert and bright-eyed, mouth open in a soft coo, looking up curiously, tiny hand stretched out, captured mid-discovery"
  "6|A 6-week-old baby with a wide joyful social smile, lying on a soft warm wooden floor with a cream knit throw underneath, looking up at someone above the camera, pure happiness"
  "7|A 7-week-old baby mid-coo, mouth open as if babbling, looking intently at their own tiny fingers held up in front of their face, lying on a cream knit blanket, fascinated expression — discovering their own voice and hands"
  "8|A 2-month-old baby (8 weeks) holding their head up at about 45 degrees during tummy time on a soft cream blanket on a warm wooden floor, alert curious expression, real milestone-in-action moment"
  "9|A 9-week-old baby lying on their back on a cream cotton sheet, intently studying their own hands held up in front of their face, mouth slightly open in concentration, the magic of self-discovery"
  "10|A 10-week-old baby on a soft warm wooden nursery floor with a cream knit blanket, lying on their side propped slightly, alert content expression, beginning to babble, tiny hand gripping a soft cloth toy"
  "11|A 11-week-old baby reaching out toward a soft cloth toy held just out of frame by a parent (only parent's hand visible), curious determined expression, lying on a cream knit blanket on a warm wooden floor, exploration moment"
  "12|A joyful 3-month-old baby holding their head up high during tummy time on a cream knit blanket, smiling wide and looking proud, soft warm wooden floor of a modern Israeli nursery in the background, milestone-celebration moment"
)

generate_one() {
  local out_path="$1" prompt="$2" label="$3"
  local tmp_subdir
  tmp_subdir="$TMP_DIR/$label-$$-$RANDOM"
  mkdir -p "$tmp_subdir"
  local attempt=0
  while [ "$attempt" -lt "$MAX_RETRY" ]; do
    attempt=$((attempt+1))
    echo "[start] $label (try $attempt)" | tee -a "$LOG"
    local err
    err=$(python3 "$SCRIPT" "$prompt" --output-dir "$tmp_subdir" --size 1024x1024 --quality medium --timeout 600 2>&1)
    local rc=$?
    if [ "$rc" -eq 0 ]; then
      local generated
      generated=$(ls "$tmp_subdir"/*.png 2>/dev/null | head -1)
      if [ -n "$generated" ]; then
        mv "$generated" "$out_path"
        echo "[done]  $label → $out_path" | tee -a "$LOG"
        rm -rf "$tmp_subdir"
        return 0
      fi
    fi
    echo "$err" >> "$LOG"
    if echo "$err" | grep -q "HTTP 429"; then
      local backoff=$((attempt * 20))
      echo "[retry] $label hit 429, sleeping ${backoff}s" | tee -a "$LOG"
      sleep "$backoff"
      continue
    fi
    if echo "$err" | grep -q "safety system"; then
      echo "[FAIL]  $label — blocked by safety filter" | tee -a "$LOG"
      rm -rf "$tmp_subdir"
      return 1
    fi
    sleep 10
  done
  echo "[FAIL]  $label — exhausted retries" | tee -a "$LOG"
  rm -rf "$tmp_subdir"
  return 1
}

echo "Total: ${#PROMPTS[@]} jobs" | tee -a "$LOG"
for entry in "${PROMPTS[@]}"; do
  IFS='|' read -r wk scene <<< "$entry"
  out="$OUT_DIR/post-$wk.png"
  full_prompt="Warm real-life lifestyle photograph, $COMMON. $scene."
  generate_one "$out" "$full_prompt" "post-$wk"
  sleep "$PACE_SEC"
done

echo "" | tee -a "$LOG"
echo "Postpartum v2 batch finished." | tee -a "$LOG"

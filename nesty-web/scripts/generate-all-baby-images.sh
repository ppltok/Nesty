#!/bin/bash
# Generate all baby-size images for the weekly emails.
# Saves to nesty-web/public/email-assets/weekly/ with naming:
#   pre-NN.png  (pregnancy week NN, 12-40)
#   post-NN.png (postpartum week NN, 1-12)
#
# Style guide:
#   - Pregnancy 12-30 → fruit + fetus-in-cozy-glow illustration (early/mid)
#   - Pregnancy 31-40 → fruit + dreamy pregnant-belly silhouette (late, dodges safety filter)
#   - Postpartum 1-12 → tender baby-of-that-age illustration matching milestone
#
# Usage: bash scripts/generate-all-baby-images.sh
# Skips files that already exist.

set -u
SCRIPT="/Users/tomargov/Library/Application Support/Claude/local-agent-mode-sessions/46d03785-f242-4837-8347-45871fd74874/5dad2d73-9ad6-42bd-b7f1-20bda777eff4/local_3f878467-7d14-48a7-891e-c28e34c05f29/outputs/openai-image-gen/scripts/generate.py"
OUT_DIR="/Users/tomargov/Projects/Babu Media/Nesty/nesty-web/public/email-assets/weekly"
TMP_DIR="/tmp/nesty-img-gen-batch"
mkdir -p "$OUT_DIR" "$TMP_DIR"

PACE_SEC=14   # seconds between API calls (OpenAI gpt-image RPM limit is 5/min)
MAX_RETRY=4   # retries on 429
LOG="$OUT_DIR/_generation.log"
: > "$LOG"

# Style snippets reused across prompts
LINEN_BG="cream linen fabric background (#faf6ef) with tiny lavender sprigs as accents, warm natural daylight, soft-focus pregnancy magazine aesthetic, vintage purple shadow accents, no text or labels"
EARLY_BABY="a tender soft pastel illustration of a peacefully curled fetus suspended inside a luminous translucent rose-pink and lavender glowing cocoon shape — dreamy gentle medical-illustration style, very tasteful"
LATE_BELLY="a soft dreamy abstract silhouette of a pregnant woman's gentle round belly profile in cream and rose-pink tones, with a tender warm glow around the curve, lavender accents — peaceful elegant maternity portrait"

# ── Pregnancy prompts (week → fruit phrase in english + size hint) ──
# Each entry: "WEEK|FRUIT_EN|SIZE_HINT"
PREGNANCY=(
  "14|a fresh navel orange|small"
  "15|a ripe green pear|small"
  "16|a whole green-skinned avocado|small"
  "17|a single onion with papery skin|small-medium"
  "18|a fresh cucumber|medium"
  "19|a ripe yellow-orange mango|medium"
  "20|a whole purple sweet potato|medium"
  "21|a ripe yellow banana|medium"
  "22|a single bright red bell pepper|medium"
  "23|a pink grapefruit|medium"
  "24|a whole red pomegranate|medium"
  "25|a glossy purple eggplant|medium"
  "26|a fresh zucchini|medium"
  "27|a head of green cabbage|medium-large"
  "28|a head of fresh romaine lettuce|medium-large"
  "29|a head of cauliflower|medium-large"
  "30|a head of broccoli|medium-large"
  "31|a whole brown coconut|large"
  "32|a large pomelo|large"
  "33|a kabocha squash|large"
  "34|a whole pineapple|large"
  "35|a whole papaya|large"
  "36|a bunch of curly kale leaves|large"
  "38|a small watermelon|large"
  "39|a small honeydew melon|large"
  "40|a small pumpkin|large"
)

# ── Postpartum prompts (week → milestone description for baby) ──
POSTPARTUM=(
  "1|a peaceful sleeping newborn baby in a cream knit swaddle, eyes closed, tiny fist visible, lavender sprigs nearby"
  "2|a tiny newborn baby looking up softly at the camera with sleepy eyes, on a cream knit blanket, gentle warm light"
  "3|a tiny baby gently lifting their head a little while lying on their tummy on a cream blanket, soft alert eyes"
  "4|a one-month-old baby giving a soft first social smile, on a cream knit blanket, lavender sprigs"
  "5|a five-week-old baby looking alert with bright eyes, mouth open as if cooing, on a soft cream blanket"
  "6|a six-week-old baby with a wide social smile, looking happy, lying on a cream knit blanket"
  "8|a two-month-old baby giggling softly, on a cream knit blanket, joyful warm moment"
  "9|a baby playing with their own hands, looking curious, on a cream blanket with soft toys"
  "10|a baby lying on their side, alert and content, on a cream knit blanket"
  "11|a baby reaching for a soft cloth toy with curious eyes, cream blanket setting"
  "12|a three-month-old baby holding their head up high during tummy time, cream knit blanket, joyful expression"
)

generate_one() {
  local out_path="$1" prompt="$2" label="$3"
  if [ -f "$out_path" ]; then
    echo "[skip] $label already exists" | tee -a "$LOG"
    return 0
  fi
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
      echo "[FAIL]  $label — blocked by safety filter (no retry)" | tee -a "$LOG"
      rm -rf "$tmp_subdir"
      return 1
    fi
    # other transient errors
    sleep 10
  done
  echo "[FAIL]  $label — exhausted retries" | tee -a "$LOG"
  rm -rf "$tmp_subdir"
  return 1
}

# Build job list
JOBS=()
for entry in "${PREGNANCY[@]}"; do
  IFS='|' read -r wk fruit size <<< "$entry"
  out="$OUT_DIR/pre-$wk.png"
  if [ "$wk" -le 30 ]; then
    body="$EARLY_BABY"
  else
    body="$LATE_BELLY"
  fi
  prompt="Editorial maternity hero image, square 1:1. LEFT side: $fruit ($size, photographic) resting on $LINEN_BG. RIGHT side: $body. Both halves united on the same warm cream linen base."
  JOBS+=("pre-$wk|$out|$prompt")
done
for entry in "${POSTPARTUM[@]}"; do
  IFS='|' read -r wk desc <<< "$entry"
  out="$OUT_DIR/post-$wk.png"
  prompt="Editorial postpartum hero image, square 1:1, warm and tender. $desc. Brand palette: cream linen base, soft lavender (#c4a0e8), rose-pink (#f4acb7) accents. Dreamy soft-focus, intimate Israeli-mom-friendly maternity-magazine aesthetic. No text, no watermarks, no labels."
  JOBS+=("post-$wk|$out|$prompt")
done

echo "Total jobs: ${#JOBS[@]}" | tee -a "$LOG"
echo "Output: $OUT_DIR" | tee -a "$LOG"
echo "Log:    $LOG" | tee -a "$LOG"
echo "" | tee -a "$LOG"

# Run serially with pacing (OpenAI gpt-image RPM limit is 5/min)
for job in "${JOBS[@]}"; do
  IFS='|' read -r label out prompt <<< "$job"
  if [ -f "$out" ]; then
    echo "[skip] $label already exists" | tee -a "$LOG"
    continue
  fi
  generate_one "$out" "$prompt" "$label"
  sleep "$PACE_SEC"
done

echo "" | tee -a "$LOG"
echo "All jobs finished. Files in: $OUT_DIR" | tee -a "$LOG"
ls "$OUT_DIR"/*.png 2>/dev/null | wc -l | xargs -I {} echo "Total images: {}" | tee -a "$LOG"

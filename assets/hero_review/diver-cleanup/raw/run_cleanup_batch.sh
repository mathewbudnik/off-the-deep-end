#!/bin/zsh
# Generates every missing cleaned frame; on a failed attempt waits 20 min and tries again (quota resets).
cd /Users/mathewbudnik/daily-lab
R=$PWD/assets/hero_review/diver-cleanup/raw
JOBS=(run:0 run:1 run:2 run:3 run:4 sidle:0 hit:0 hit:1 hit:2 hit:3 hit:4 hit:5 dash:0 dash:1 dash:2 dash:3 dash:4 dash:5)
deadline=$(( $(date +%s) + 14*3600 ))
for j in $JOBS; do
  t=${j%%:*}; i=${j##*:}; out=$R/gen_clean_${t}_f${i}_v1.png
  while [[ ! -s $out && $(date +%s) -lt $deadline ]]; do
    { cat $R/brief_cleanup_anim_common.txt
      echo "SOURCE image 1 is $R/edit_src_${t}_f${i}.png."
      echo "Save as $out (PNG, 1024x1024) and reply with the absolute path of every file you saved."
    } > $R/brief_clean_${t}_f${i}.txt
    ~/.local/bin/agy -p "$(cat $R/brief_clean_${t}_f${i}.txt)" --print-timeout 600s > $R/log_clean_${t}_f${i}_v1.txt 2>&1
    if [[ -s $out ]]; then echo "OK $t $i $(date +%H:%M)"; else echo "FAIL $t $i $(date +%H:%M): $(tail -c 200 $R/log_clean_${t}_f${i}_v1.txt | tr '\n' ' ')"; sleep 1200; fi
  done
done
echo DONE

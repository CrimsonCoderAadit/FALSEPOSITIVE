#!/bin/bash
set -e

S2_IMG_DIR="public/seasons/s2/img"
BACKUP_DIR="img_backup"

for img in s2_bg_ep3_lawyer s2_acc_bg s2_debrief_bg s2_epilogue_bg s2_recap_bg s2_ending_scapegoat; do
  file="$BACKUP_DIR/$img.jpg"
  target="$S2_IMG_DIR/$img.jpg"
  
  if [ -f "$file" ]; then
    echo "Processing $img..."
    # Convert to JPEG first to ensure JPEG compression works
    sips -s format jpeg "$file" --out "$target" > /dev/null
    
    # Compress main image
    sips -Z 1920 "$target" -s formatOptions 50 > /dev/null
    
    # Check size, if > 400KB, resize further
    size=$(stat -f%z "$target")
    if [ $size -gt 400000 ]; then
      echo "Compressing further $target (size $size)"
      sips -Z 1280 "$target" -s formatOptions 40 > /dev/null
    fi
    
    # Generate blur up placeholder (20px wide)
    sips -z 11 20 "$target" --out "$S2_IMG_DIR/${img}_blur.jpg" > /dev/null
  else
    echo "Missing $file"
  fi
done

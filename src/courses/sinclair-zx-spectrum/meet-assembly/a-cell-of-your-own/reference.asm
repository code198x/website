; Meet Assembly, practice: a cell of your own.
; Cyan border. A striped byte, %10101010, at the top-left, white on red.
 org 32768
start:
 ld a,5              ; cyan
 out ($FE),a         ; the border
 ld a,%10101010      ; the stripes
 ld ($4000),a        ; the first byte of the screen
 ld a,23             ; white ink, 7, and red paper, 8 times 2
 ld ($5800),a        ; the colour of the first cell
hold:
 jr hold
 end start

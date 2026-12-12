; Meet Assembly, stage 4: ink and paper.
; The pixels are yellow on blue.
 org 32768
start:
 ld a,%11000011      ; the eight pixels
 ld ($4000),a        ; the first byte of the screen
 ld a,14             ; yellow ink, 6, and blue paper, 8 times 1
 ld ($5800),a        ; the colour of the first cell
hold:
 jr hold
 end start

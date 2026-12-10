; Meet Assembly, stage 4: ink and paper.
; The pixels are yellow on blue.
 org 32768
start:
 ld a,%11000011      ; the eight pixels
 ld ($4000),a        ; the first byte of the screen
 ld hl,$5800         ; the colour of the first cell
 ld (hl),%00001110   ; blue paper, yellow ink
hold:
 jr hold
 end start

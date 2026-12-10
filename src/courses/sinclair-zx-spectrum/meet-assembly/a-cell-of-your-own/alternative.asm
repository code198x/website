; Meet Assembly, practice: a cell of your own.
; Cyan border. A striped byte, %10101010, at the top-left, white on red.
 org 32768
start:
 ld a,23
 ld ($5800),a
 ld a,$AA
 ld ($4000),a
 ld a,5
 out ($FE),a
hold:
 jr hold
 end start

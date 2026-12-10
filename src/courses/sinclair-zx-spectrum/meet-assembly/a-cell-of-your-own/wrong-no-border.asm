; expect: The border is white
; Meet Assembly, practice: a cell of your own.
; Cyan border. A striped byte, %10101010, at the top-left, white on red.
 org 32768
start:
 ld a,%10101010
 ld ($4000),a
 ld a,23
 ld ($5800),a
hold:
 jr hold
 end start

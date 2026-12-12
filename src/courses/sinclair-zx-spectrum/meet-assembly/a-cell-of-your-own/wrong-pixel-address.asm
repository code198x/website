; expect: The pixel byte at $4000 is 00010111
; Meet Assembly, practice: a cell of your own.
; Cyan border. A striped byte, %10101010, at the top-left, white on red.
 org 32768
start:
 ld a,5
 out ($FE),a
 ld a,%10101010
 ld ($4000),a
 ld a,23
 ld ($4000),a
hold:
 jr hold
 end start

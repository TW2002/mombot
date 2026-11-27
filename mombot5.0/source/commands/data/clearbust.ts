gosub :loadvars~loadvars
gosub :help~initialize
setvar $help~help[1] $help~tab&"clearbust"
setvar $help~help[2] $help~tab&"  - Clears a sector of the busted/fake busted flags."
setvar $help~help[3] $help~tab&" "
setvar $help~help[3] $help~tab&"  Usage: clearbust [sector]"
gosub :help~helpfile

isnumber $test $bot~parm1
if ($test = 0)
	setvar $switchboard~message "Invalid sector parameter.*"
	gosub :switchboard~switchboard
	halt
end

if ($bot~parm1 < 2) or ($bot~parm1 > sectors)
	setvar $switchboard~message "Sector parameter out of range.*"
	gosub :switchboard~switchboard
	halt
end

getsectorparameter $bot~parm2 "BUSTED" $busted
getsectorparameter $bot~parm2 "FAKEBUST" $fakebust

if ($busted > 0) or ($fakebust > 0)
	setsectorparameter $bot~parm2 "BUSTED" ""
	setsectorparameter $bot~parm2 "FAKEBUST" ""
	setsectorparameter $bot~parm2 "BUSTDATE" ""
else
	setvar $switchboard~message "No busted or fake busted flags to clear.*"
	gosub :switchboard~switchboard
	halt
end

if ($busted > 0) and ($fakebust <= 0)
	setvar $switchboard~message "Cleared busted flag.*"
	gosub :switchboard~switchboard
elseif ($busted <= 0) and ($fakebust > 0)
	setvar $switchboard~message "Cleared fake busted flag.*"
	gosub :switchboard~switchboard
else
	setvar $switchboard~message "Cleared busted and fake busted flags.*"
	gosub :switchboard~switchboard
end

halt

#include "source\include\help"
#include "source\include\player.ts"
#include "source\include\loadvars.ts"

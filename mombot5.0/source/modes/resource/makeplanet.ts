# Original script Copyright (C) 2005 Remco Mulder

gosub :loadvars~loadvars

gosub :help~initialize
setvar $help~help[1]    $help~tab&"makeplanet {ewarp} {count:x} {create:} {"&#34&"custom planet name"&#34&"} "
setvar $help~help[2]    $help~tab&"       "
setvar $help~help[3]    $help~tab&"     {ewarp}  - Will refurb torps and atomics by ewarp "
setvar $help~help[4]    $help~tab&"                This is NOT safe."
setvar $help~help[5]    $help~tab&"       "
setvar $help~help[6]    $help~tab&"   {count:x}  - Number of planets to make."
setvar $help~help[7]    $help~tab&"       "
setvar $help~help[8]    $help~tab&"   {create:}  - Planet type text to make. First word or quoted"
setvar $help~help[9]    $help~tab&"                full type, or first words separated by commas."
setvar $help~help[10]    $help~tab&"                Default will use keeper planets in preferences."
setvar $help~help[11]    $help~tab&"                "
setvar $help~help[12]   $help~tab&"{custom name} - Name the planet will be.  Otherwise it's a random   "
setvar $help~help[13]   $help~tab&"                name from a database              "
setvar $help~help[14]   $help~tab&"                              "
setvar $help~help[15]   $help~tab&"      {strip} - Strip the made planets of products. Must start"
setvar $help~help[16]   $help~tab&"                on the planet to fill.               "
setvar $help~help[17]   $help~tab&"                              "
setvar $help~help[18]   $help~tab&"      Examples:                   "
setvar $help~help[19]   $help~tab&"            >makeplanet create:earth,volcanic,oceanic "
setvar $help~help[20]   $help~tab&"            >makeplanet ewarp strip create:earth         "
setvar $help~help[21]   $help~tab&"            >makeplanet create:"&#34&"Romulan Haven"&#34&" "
setvar $help~help[22]   $help~tab&"                              "
setvar $help~help[23]   $help~tab&"               - Originally written by Xide"
gosub :help~helpfile

loadvar $game~genesis_cost
loadvar $game~atomic_cost
loadvar $map~stardock
loadvar $bot~folder
loadvar $game~max_planets_per_sector
loadvar $planet~planet_file

gosub :player~quikstats
setvar $startinglocation $player~current_prompt
setvar $startingplanet 0
setvar $startingcredits $player~credits

if ($startinglocation = "Citadel")
	send "q"
	gosub :planet~getplanetinfo
	setvar $startingplanet $planet~planet
	send "q"
elseif ($startinglocation = "Planet")
	gosub :planet~getplanetinfo
	setvar $startingplanet $planet~planet
	send "q"
elseif ($startinglocation <> "Command")
	setvar $switchboard~message "Have to be on Command, Planet, or Citadel prompt to start makeplanet.*"
	gosub :switchboard~switchboard
	halt
end

gosub :planet~loadplanetinfo

getwordpos " "&$bot~user_command_line&" " $pos "ewarp"
setvar $warptype "T"
if ($pos > 0)
	setvar $warptype "E"
elseif ($player~twarp_type = 0)
	setvar $switchboard~message "twarp specified but no twarp available, halting.*"
	gosub :switchboard~switchboard
	halt
end

getwordpos " "&$bot~user_command_line&" " $pos "strip"
if ($pos > 0)
	if ($startingplanet = 0)
		setvar $switchboard~message "Must start on a planet to use strip option.*"
		gosub :switchboard~switchboard
		halt
	end
	setvar $strip true
	setvar $planet~planettofill $planet~planet
	setvar $startingplanet $planet~planet
	setvar $planet~emptyfuel true
	setvar $planet~emptyorganics true
	setvar $planet~emptyequipment true
else
	setvar $strip false
end

getwordpos " "&$bot~user_command_line&" " $pos "create:"
if ($pos > 0)
	setvar $create_source " "&$bot~user_command_line&" "
	gettext $create_source $create_list "create:" " "
	cuttext $create_list $create_first 1 1
	if ($create_first = #34)
		gettext $create_source $create_list "create:"&#34 #34
		striptext $bot~user_command_line "create:"&#34&$create_list&#34
	else
		striptext $bot~user_command_line "create:"&$create_list
	end
	trim $create_list
	getwordpos $create_list $pos ","
	if ($pos > 0)
		splittext $create_list $wantedplanets  ","
	else
		setarray $wantedplanets 1
		setvar $wantedplanets[1] $create_list
		setvar $wantedplanets 1
	end
else
	setvar $i 1
	setvar $foundplanet false
	setvar $isakeeper false
	while (($i <= $planet~planetcounter) and ($foundplanet = false))
		if ($planet~planetlist[$i][7] = true)
			setvar $isakeeper true
		end
		add $i 1
	end
	if ($isakeeper <> true)
		setvar $switchboard~message "Create list not defined, and no keeper planets defined in preferences.*"
		gosub :switchboard~switchboard
		halt
	end
end

getwordpos " "&$bot~user_command_line&" " $pos "count:"
if ($pos > 0)
	gettext " "&$bot~user_command_line&" " $count "count:" " "
	isnumber $test $count
	if ($test = false)
		setvar $switchboard~message "Invalid count specified, halting.*"
		gosub :switchboard~switchboard
		halt
	end
else
	setvar $count 1
end

setvar $custom_planet_name ""
getwordpos $bot~user_command_line $pos #34
if ($pos > 0)
	setvar $bot~user_command_line $bot~user_command_line&" "
	gettext " "&$bot~user_command_line&" " $custom_planet_name " "&#34 #34&" "
	if ($custom_planet_name <> "")
		striptext $bot~user_command_line " "&#34&$custom_planet_name&#34&" "
		cuttext $custom_planet_name $first_letter 1 1
		cuttext $custom_planet_name $rest_of_letters 2 9999
		uppercase $first_letter
		setvar $custom_planet_name $first_letter&$rest_of_letters
	end
end

gosub :planetnames~make_planet_array

setvar $show_window false
if ($count > 5)
	setvar $show_window true
	window "STATUS" 350 150 "makeplanet - "&GAMENAME "ONTOP"
end

setvar $madenum 0
while ($madenum < $count)
	add $madenum 1
	gosub :makeplanet
	if ($show_window = true)
		gosub :updatewindow
	end
end

if (($startinglocation = "Citadel") or ($startinglocation = "Planet"))
	setvar $planet~planet $startingplanet
	gosub :planet~landingsub
end

halt

:makeplanet
# sys_check

setvar $failed 0
gosub :player~quikstats

setvar $sector $player~current_sector
setvar $credits $player~credits
setvar $holds $player~total_holds
setvar $torps $player~genesis
setvar $dets $player~atomic
setvar $figs $player~fighters
setvar $shield $player~shields

# see if we really can twarp
if ($sector <> $map~stardock) and ((sector.figs.quantity[$sector] <= 0) or ((sector.figs.owner[$sector] <> "belong to your Corp") and (sector.figs.owner[$sector] = "yours")))
	setvar $switchboard~message "Cannot twarp safely, so halting.  Make sure fighter is in sector.*"
	gosub :switchboard~switchboard
	halt
end

setvar $announce_message ""

:bust
if ($torps <= 0) or ($dets <= 1)
	# resupply
	gosub :sub_resupply
end

if ($failed > 0)
	return
end

send "uy n " #8 #8
subtract $torps 1
setslinetrigger 1 :bust_testplanet "What do you want to name"
pause

:bust_testplanet
setvar $type currentline
getwordpos $type $type_pos ","
if ($type_pos > 0)
	cuttext $type $type ($type_pos + 1) 9999
else
	getword $type $type 11
	striptext $type ")"
end
trim $type
lowercase $type

if ($wantedplanets[1] = 0)
	setvar $planet~planet_type $type
	lowercase $planet~planet_type
	striptext $planet~planet_type ")"
	#echo $planet~planet_type&"*"

	setvar $i 1
	setvar $foundplanet false
	setvar $isakeeper false
	while (($i <= $planet~planetcounter) and ($foundplanet = false))
		lowercase $planet~planetlist[$i]
		lowercase $planet~planet_type
		getwordpos $planet~planetlist[$i] $pos $planet~planet_type
		if ($pos > 0)
			setvar $isakeeper $planet~planetlist[$i][7]
			setvar $foundplanet true
		end
		add $i 1
	end
	if ($isakeeper = true)
		goto :bust_wanted
	end
else
	if ($wantedplanets = 0)
		setvar $switchboard~message "Somehow no wanted planets are defined.  Halting.*"
		gosub :switchboard~switchboard
		halt
	end
	# see if we want it
	setvar $i 1
	while ($i <= $wantedplanets)
		setvar $wanted_type $wantedplanets[$i]
		trim $wanted_type
		lowercase $wanted_type
		getwordpos $type $type_pos $wanted_type
		if ($type_pos > 0)
			setvar $announce_message "Made "&$wantedplanets[$i]&" planet!.*"
			goto :bust_wanted
		else
			#setVar $SWITCHBOARD~message "Looking for "&$WantedPlanets[$i]&", but found "&$Type&" instead.*"
			#gosub :SWITCHBOARD~switchboard
		end
		add $i 1
	end
end

# we don't want it
getrnd $name 1000 99999
mergetext "Kill-" $name $longname
send $longname "*cl"
waitfor "Command [TL="

# get its ID
settextlinetrigger 1 :bust_landed "Landing sequence engaged..."
settextlinetrigger 2 :bust_getid $longname
pause

:bust_getid
setvar $line currentline
striptext $line "<"
striptext $line ">"
getword $line $planetid 1
send $planetid "* "
killtrigger 1

:bust_landed
killtrigger 2
gosub :planet~getplanetinfo
gosub :planet~updateplanetprods

if ($strip = true)
	setvar $planet~planettostrip $planetid
	gosub :planet~stripplanet
	gosub :player~currentprompt
	if ($player~current_prompt = "Citadel")
		send "q"
			elseif ($player~current_prompt = "Command")
				setvar $planet~planet $planetid
				gosub :planet~landingsub
			end
	end
# nuke it
send "zdy  "
subtract $dets 1
goto :bust

:bust_wanted
# give it a nice name

	if ($custom_planet_name = "")
		getrnd $planet~planet_pointer 1 1000
		setvar $first_part $planetnames~planet_names[$planet~planet_pointer]
		getword $first_part $first_half 1
		getrnd $planet~planet_pointer 1 1000
		setvar $second_part $planetnames~planet_names[$planet~planet_pointer]
	getrnd $flip_a_coin 1 2
	getword $second_part $last_half $flip_a_coin
	if (($last_half = "")  or ($last_half = "0"))
		getword $second_part $last_half 1
	end
	setvar $planet~planetlabel $first_half&" "&$last_half
	setvar $name $planet~planetlabel
else
	setvar $name $custom_planet_name
end
#send $name "*cl"
send $name "* c "
return

# get its ID
waiton "Should this be a"
settextlinetrigger 1 :bust_landed2 "Landing sequence engaged..."
settextlinetrigger 2 :bust_getid2 $name
pause

:bust_getid2
setvar $line currentline
striptext $line "<"
striptext $line ">"
getword $line $planetid 1
send "q*"
killtrigger 1
if ($announce_message <> "")
	setvar $switchboard~message $announce_message
	gosub :switchboard~switchboard
	setvar $announce_message ""
end
return

:bust_landed2
settextlinetrigger 1 :bust_landed3 "Planet #"
pause

:bust_landed3
getword currentline $planetid 2
striptext $planetid "#"
killtrigger 2
send "q"
if ($announce_message <> "")
	setvar $switchboard~message $announce_message
	gosub :switchboard~switchboard
	setvar $announce_message ""
end
return

:sub_resupply
if ($credits < $creditlimit)
	# low on cash
	setvar $failed 1
	return
end

gosub :player~quikstats
setvar $buyfigs ($figs - $player~fighters)
setvar $buyshield ($shield - $player~shields)
setvar $credits $player~credits

loadvar $map~stardock

if ($sector = $map~stardock)
	goto :skiptwarp
end

if ($warptype = "T")
	# TWarp to stardock
	gosub :calc_twarp_ore
	if ($failed > 0)
		return
	end
	if ($ore_short > 0)
		if ($empty_holds < $ore_short)
			send "j y q * "
			gosub :player~quikstats
			gosub :calc_twarp_ore
		end

		setvar $seek_product 1
		setvar $seek_holds $ore_short
		gosub :seekproduct
		gosub :player~quikstats
		gosub :calc_twarp_ore
		if ($failed > 0)
			return
		end
		if ($ore_short > 0)
			setvar $switchboard~message "Could not load enough ore for the StarDock resupply round trip.*"
			gosub :switchboard~switchboard
			setvar $failed 1
			return
		end
	end

	setvar $player~warpto $map~stardock
	gosub :move~twarp
	gosub :player~quikstats
	if ($player~twarpsuccess = false) or ($player~current_sector <> $map~stardock)
		setvar $switchboard~message "twarp failed: " & $player~msg & "*"
		gosub :switchboard~switchboard
		halt
	end
end

:skiptwarp
send "ps  g yg qh t"
waitfor "Planning on starting a colony eh?"

settexttrigger resupply_gettorps :resupply_gettorps ") [0] ?"
pause

:resupply_gettorps
getword currentline $resupply_torps 9
striptext $resupply_torps ")"
setvar $resupply_torps_to_buy 0
if ($torps < 20)
	setvar $resupply_torps_to_buy (20 - $torps)
	if ($resupply_torps_to_buy > $resupply_torps)
		setvar $resupply_torps_to_buy $resupply_torps
	end
end
send $resupply_torps_to_buy "*a"
add $torps $resupply_torps_to_buy

waitfor "We have the standard Nuerevy Atomic Detonator"
settexttrigger resupply_getdets :resupply_getdets ") [0] ?"
pause

:resupply_getdets
getword currentline $resupply_dets 9
striptext $resupply_dets ")"
send $resupply_dets "*"
add $dets $resupply_dets

if ($buyfigs > 0) or ($buyshield > 0)
	send "qs p "

	if ($buyfigs > 0)
		send "b" $buyfigs "*"
	end
	if ($buyshield > 0)
		send "c" $buyshield "*"
	end

	send "q"
end

send "qq"

if ($sector = $map~stardock)
	goto :skiptwarp2
end

if ($warptype = "T")
	setvar $player~warpto $sector
	gosub :move~twarp
	gosub :player~quikstats
	if ($player~twarpsuccess = false) or ($player~current_sector <> $sector)
		setvar $switchboard~message "twarp failed: " & $player~msg & "*"
		gosub :switchboard~switchboard
		halt
	end
else
	setvar $warp~mode $warptype
	setvar $warp~dest $sector
	gosub :warp
end

:skiptwarp2
return

:seekproduct
if ($seek_holds = 0)
	gosub :player~quikstats
	setvar $seek_holds $player~total_holds
end

:seek_gogather
setvar $move~checksub ":seek_checksector"
send "d"
gosub :move~move

if ($seek_found = "P")

	:seek_buyproduct
	if ($seek_product = 1)
		setvar $haggle~buyprod "Fuel"
	elseif ($seek_product = 2)
		setvar $haggle~buyprod "Organics"
	else
		setvar $haggle~buyprod "Equipment"
	end

	setvar $haggle~quantity 0
	setvar $haggle~sector $seek_source_sector
	send "pt"
	gosub :haggle~haggle

	if ($haggle~abort)
		goto :seek_buyproduct
	end
else
	send "tnt"&$seek_product "*q"
end
return

:seek_checksector
setvar $findproduct~quantity $seek_holds
setvar $findproduct~product $seek_product
setvar $findproduct~ignorelist $seek_ignorelist
setvar $findproduct~stayonplanet 1
setvar $findproduct~sector $move~cursector

gosub :findproduct~findproduct

setvar $seek_ignorelist $findproduct~ignorelist

if ($findproduct~location <> 0)
	setvar $move~found 1
	setvar $seek_source_sector $move~cursector
	setvar $seek_found $findproduct~location
end

return

:calc_twarp_ore
setvar $ore_required 0
setvar $ore_short 0
setvar $empty_holds ($player~total_holds - ($player~ore_holds + $player~organic_holds + $player~equipment_holds + $player~colonist_holds))

getdistance $dist1 $player~current_sector $map~stardock
getdistance $dist2 $map~stardock $sector

if ($player~current_sector <> $map~stardock)
	if ($dist1 <= 0)
		setvar $switchboard~message "Insufficient warp data plotting course to StarDock for makeplanet.*"
		gosub :switchboard~switchboard
		setvar $failed 1
		return
	end
end

if ($sector <> $map~stardock) and ($dist2 <= 0)
	setvar $switchboard~message "Insufficient warp data plotting return course from StarDock for makeplanet.*"
	gosub :switchboard~switchboard
	setvar $failed 1
	return
end

# A red ship locks outside FedSpace; reserve fuel for any entry the probe can choose.
if ($player~alignment < 1000) and ($dist1 > 1)
	setvar $ore_entry_index 1
	while ($ore_entry_index <= sector.warpincount[$map~stardock])
		setvar $ore_entry sector.warpsin[$map~stardock][$ore_entry_index]
		if ($ore_entry > 10)
			getdistance $ore_entry_distance $player~current_sector $ore_entry
			if ($ore_entry_distance > $dist1)
				setvar $dist1 $ore_entry_distance
			end
		end
		add $ore_entry_index 1
	end
end

setvar $ore_required (($dist1 + $dist2) * 3)
if ($ore_required > $player~total_holds)
	setvar $switchboard~message "Not enough cargo capacity for the StarDock resupply round trip.*"
	gosub :switchboard~switchboard
	setvar $failed 1
	return
end
if ($player~ore_holds < $ore_required)
	setvar $ore_short ($ore_required - $player~ore_holds)
end

return

:warp
send $warp~dest "*"

settextlinetrigger makeplanet_warp_arrived :warp_arrived "You are already in that sector!"
settextlinetrigger makeplanet_warp_begin :warp_begin "<Move>"
pause

:warp_begin
killtrigger makeplanet_warp_arrived
setstrigger makeplanet_warp_start :warp_start "Engage the Autopilot?"
settexttrigger makeplanet_warp_twarp :warp_twarp "Do you want to engage"
settextlinetrigger makeplanet_warp_single :warp_single "Sector  :"
pause

:warp_twarp
send "n"

:warp_start
send "e"

:warp_single
killtrigger makeplanet_warp_start
killtrigger makeplanet_warp_twarp
killtrigger makeplanet_warp_single

setvar $warp_stopprompt 1
setvar $warp_mineprompt 1

:warp_mid
killtrigger makeplanet_warp_tollfigs
killtrigger makeplanet_warp_figs
killtrigger makeplanet_warp_stopprompt
killtrigger makeplanet_warp_minesprompt
killtrigger makeplanet_warp_nextsector
killtrigger makeplanet_warp_arrived
settextlinetrigger makeplanet_warp_nextsector :warp_nextsector "Sector  :"
settextlinetrigger makeplanet_warp_tollfigs :warp_tollfigs "You have to destroy the fighters or pay"
settextlinetrigger makeplanet_warp_figs :warp_figs "You have to destroy the fighters to remain"
settexttrigger makeplanet_warp_stopprompt :warp_stopprompt "Stop in this sector"
settexttrigger makeplanet_warp_minesprompt :warp_minesprompt "Mined Sector:"
setstrigger makeplanet_warp_arrived :warp_arrived "Command [TL="
pause

:warp_nextsector
setvar $warp_stopprompt 1
setvar $warp_mineprompt 1
goto :warp_mid

:warp_tollfigs
if ($move~attack = 3)
	send "py"
else
	send "a9999*"
end
goto :warp_mid

:warp_figs
send "a9999*"
goto :warp_mid

:warp_stopprompt
if ($warp_stopprompt)
	send "n"
	setvar $warp_stopprompt 0
end
goto :warp_mid

:warp_minesprompt
if ($warp_mineprompt)
	send "n"
	setvar $warp_mineprompt 0
end
goto :warp_mid

:warp_arrived
killtrigger makeplanet_warp_begin
killtrigger makeplanet_warp_start
killtrigger makeplanet_warp_twarp
killtrigger makeplanet_warp_single
killtrigger makeplanet_warp_nextsector
killtrigger makeplanet_warp_tollfigs
killtrigger makeplanet_warp_figs
killtrigger makeplanet_warp_stopprompt
killtrigger makeplanet_warp_minesprompt
killtrigger makeplanet_warp_arrived
return

#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
:updatewindow
#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
if ($show_window <> true)
	return
end
setvar $msg ""
setvar $cashamount $madenum
gosub :commasize
setvar $msg $msg&"Planets Made:         "&$cashamount&" / "
setvar $cashamount $count
setvar $msg $msg&$cashamount&"*"
setvar $cashamount ($startingcredits - $player~credits)
gosub :commasize
setvar $msg $msg&"Credits Spent:        "&$cashamount&"*"
setvar $cashamount $player~credits
gosub :commasize
setvar $msg $msg&"Credits Remaining:    "&$cashamount&"*"
setwindowcontents "STATUS" $msg
return

:commasize
isnumber $tst $cashamount
if ($tst = FALSE)
	echo "***"
	echo ANSI_14&" Script Halted - CashAmount Invalid"
	echo "***"
	halt
end
if ($cashamount < 1000)
elseif ($cashamount < 1000000)
	getlength $cashamount $len
	setvar $len ($len - 3)
	cuttext $cashamount $tmp 1 $len
	cuttext $cashamount $tmp1 ($len + 1) 999
	setvar $tmp $tmp&","&$tmp1
	setvar $cashamount $tmp
elseif ($cashamount <= 999999999)
	getlength $cashamount $len
	setvar $len ($len - 6)
	cuttext $cashamount $tmp 1 $len
	setvar $tmp $tmp&","
	cuttext $cashamount $tmp1 ($len + 1) 3
	setvar $tmp $tmp&$tmp1&","
	cuttext $cashamount $tmp1 ($len + 4) 999
	setvar $tmp $tmp&$tmp1
	setvar $cashamount $tmp
end
return

:pad
setvar $pad 1
getlength $cashamount $len
setvar $len (10 - $len)
while ($pad <= $len)
	setvar $cashamount " "&$cashamount
	add $pad 1
end
return

# includes:

include "source\include\move"
include "source\include\loadvars"
include "source\include\findproduct"
include "source\include\haggle"
include "source\include\planetnames"
include "source\include\help"
include "source\include\move"
include "source\include\switchboard.ts"

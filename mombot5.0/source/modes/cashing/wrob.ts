logging "OFF"
gosub :loadvars~loadvars
loadvar $atomic_cost
loadvar $beacon_cost
loadvar $corbo_cost
loadvar $cloak_cost
loadvar $probe_cost
loadvar $planet_scanner_cost
loadvar $limpet_cost
loadvar $armid_cost
loadvar $photon_cost
loadvar $holo_cost
loadvar $density_cost
loadvar $disruptor_cost
loadvar $genesis_cost
loadvar $twarpi_cost
loadvar $twarpii_cost
loadvar $psychic_cost
loadvar $photons_enabled
loadvar $max_commands
loadvar $multiple_photons
loadvar $colonist_regen
loadvar $steal_factor
loadvar $clear_bust_days
loadvar $game~steal_factor
loadvar $game~actual_rob_factor
loadvar $game~clear_bust_days
loadvar $production_rate
loadvar $production_regen
loadvar $debris_loss
loadvar $radiation_lifetime
loadvar $limpet_removal_cost
loadvar $max_planets_per_sector

if (($steal_factor = 0) and ($game~steal_factor > 0))
	setvar $steal_factor $game~steal_factor
	savevar $steal_factor
end
if (($clear_bust_days = 0) and ($game~clear_bust_days > 0))
	setvar $clear_bust_days $game~clear_bust_days
	savevar $clear_bust_days
end
setvar $no_credits_file $bot~folder&"/MOM_"&gamename&"_No_Credits.txt"

loadvar $newprompt
loadvar $surroundavoidshieldedonly
loadvar $surroundautocapture
loadvar $surroundavoidallplanets
loadvar $surrounddontavoid
loadvar $surroundoverwrite
loadvar $surroundpassive
loadvar $surroundnormal
loadvar $username
loadvar $defendercapping
loadvar $safe_ship
loadvar $bot_team_name
loadvar $subspace

:wrob_start
gosub :help~initialize
setvar $help~help[1] $help~tab&"Travels universe robbing ports."
setvar $help~help[2] $help~tab&"       "
setvar $help~help[3] $help~tab&"  Usage: wrob [minimum rob amount] {upgraded} {skipcim} {clear_empty}"
setvar $help~help[4] $help~tab&"       "
setvar $help~help[5] $help~tab&"Options:"
setvar $help~help[6] $help~tab&"   [minimum rob amount]  Amount that must be on port before robbing."
setvar $help~help[7] $help~tab&"   {upgraded}            Only visit upgraded ports."
setvar $help~help[8] $help~tab&"   {skipcim}             Skip CIM port report before running."
setvar $help~help[9] $help~tab&"   {skipxxb}             Skip EQU buyers."
setvar $help~help[10] $help~tab&"   {twarp}               Use twarp to move."
setvar $help~help[11] $help~tab&"   {bwarp}               Use bwarp to move."
setvar $help~help[12] $help~tab&"   {clear_empty}         Delete the empty port file."
gosub :help~helpfile

:merchant
gosub :player~quikstats
setvar $startinglocation $player~current_prompt
if ($startinglocation <> "Citadel")
	setvar $switchboard~message "You must run World Rob command from a Citadel prompt.*"
	gosub :switchboard~switchboard
	halt
end

setvar $minimumport $bot~parm1
isnumber $number $minimumport
if ($number <> 1)
	setvar $switchboard~message "Minimum rob amount entered is not a number!*"
	gosub :switchboard~switchboard
	halt
end
if ($minimumport <= 0)
	setvar $switchboard~message "Minimum rob amount must be greater than 0.*"
	gosub :switchboard~switchboard
	halt
end

getwordpos $bot~user_command_line $pos "skipcim"
if ($pos > 0)
	setvar $skipcim true
else
	setvar $skipcim false
end

getwordpos $bot~user_command_line $pos "upgraded"
if ($pos > 0)
	setvar $visitupgraded true
else
	setvar $visitupgraded false
end

getwordpos $bot~user_command_line $pos "skipxxb"
if ($pos > 0)
	setvar $skipxxb true
else
	setvar $skipxxb false
end

getwordpos $bot~user_command_line $pos "bwarp"
if ($pos > 0)
	setvar $bwarp true
else
	setvar $bwarp false
end

getwordpos $bot~user_command_line $pos "twarp"
if ($pos > 0)
	setvar $twarp true
else
	setvar $twarp false
end

if ($twarp = true) and ($bwarp = true)
	setvar $switchboard~message "Cannot use both twarp and bwarp simultaneously.*"
	gosub :switchboard~switchboard
	halt
end

if ($twarp = true) or ($bwarp = true)
	setvar $pwarp false
else
	setvar $pwarp true
end

:merchant
killalltriggers
setarray $checkedports sectors
setarray $que sectors
setarray $checked sectors
send "q"
swaiton "Planet command (?"
gosub :getplanetinfo
send "c"

if ($citadel < 4) and ($pwarp = true)
	setvar $switchboard~message "Use bwarp or twarp if running from a planet that cannot pwarp.*"
	gosub :switchboard~switchboard
	halt
end

gosub :player~quikstats
setvar $sectorcount 10
setvar $totalholds 0
setvar $spentcredits 0
setvar $startingsector $player~current_sector

if ($skipcim = false)
	setvar $switchboard~message "World Rob Downloading Current Port CIM Data - Comms Off*"
	gosub :switchboard~switchboard
	send "^rq"
	waitfor ": ENDINTERROG"
	setvar $switchboard~message "World Rob CIM Port Data Complete - Comms Back On*"
	gosub :switchboard~switchboard
end

lowercase $bot~parm1
if ($bot~parm1 = "clear_empty")
	delete $no_credits_file
	setvar $switchboard~message "'No Money' file for this bot has been cleared.*"
	gosub :switchboard~switchboard
	halt
end

setarray $empty_grid sectors
fileexists $exists $no_credits_file
if ($exists)
	setvar $switchboard~message "Reading 'No Money' Ports from file..*"
	gosub :switchboard~switchboard
	setvar $read_count 1
	read $no_credits_file $temp $read_count
	while ($temp <> "EOF")
		getword $temp $bustlocation 1
		setvar $empty_grid[$bustlocation] true
		add $read_count 1
		read $no_credits_file $temp $read_count
	end
else
	setvar $switchboard~message "No 'No Money' file, starting clean..*"
	gosub :switchboard~switchboard
end

setvar $infinity 1000
while (1 < $infinity)
	if (($player~unlimitedgame = false) and ($player~turns <= $bot~bot_turn_limit))
		setvar $switchboard~message "Turns too low to continue.*"
		gosub :switchboard~switchboard
		goto :doneworldrob
	end
	setvar $isfigged false
	:nextsec
	while ($isfigged <> true)
		gosub :findnearestrobport
		gosub :checkport
		if ($foundport <> true)
			goto :nextsec
		end
		getsectorparameter $nearfig "FIGSEC" $isfigged
		if ($isfigged <> true)
			goto :nextsec
		end
		setvar $player~warpto $nearfig
		gosub :movein
		if ($movesuccess = false)
			goto :nextsec
		end
		gosub :rob
		if ($pwarp = false)
			setvar $player~warpto $startingsector
			gosub :move~twarp
			if ($player~twarpsuccess = false)
				setvar $switchboard~message $player~msg&"*"
				gosub :switchboard~switchboard
				halt
			end
			gosub :landingsub
			if ($isbust = true)
				setvar $lsd~lsd_command "0@0@0@0@0@N@0@0@0@N@0@0@N@M@0@0@0@0@0@0"
				gosub :lsd~lsd
				setvar $isbust false
			end
		end
		gosub :player~quikstats
	end
end

:movein
setvar $movesuccess false
send "qmnt*tnt1*c"
waiton "Planet command"
waiton "Citadel command"
if ($pwarp = true)
	setvar $planet~warpto $player~warpto
	gosub :planet~pwarp
	if ($planet~pwarpsuccess = true)
		setvar $movesuccess true
	else
		setvar $switchboard~message $planet~msg&"*"
		gosub :switchboard~switchboard
	end
	return
end
if ($twarp = true)
	gosub :move~twarp
	if ($player~twarpsuccess = true)
		setvar $movesuccess true
	else
		setvar $switchboard~message $player~msg&"*"
		gosub :switchboard~switchboard
	end
else
	gosub :move~bwarp
	if ($player~bwarpsuccess = true)
		setvar $movesuccess true
	else
		setvar $switchboard~message $player~msg&"*"
		gosub :switchboard~switchboard
	end
end
return

:doneworldrob
if ($pwarp = true)
	send "p"&$startingsector&"*y"
end
setvar $switchboard~message "World Rob completed.*"
gosub :switchboard~switchboard
halt

:checkport
setvar $foundport false
setvar $port~target $nearfig
gosub :port~getportdbinfo
if ($port~foundport = true)
	if ($skipxxb = true) and (port.buyequip[$nearfig] = true)
		setvar $checkedports[$nearfig] true
		setvar $foundport false
		return
	else
		setvar $foundport true
		return
	end
end
setvar $port~remoteport $nearfig
gosub :port~getportinfo
if ($port~foundport = true)
	if ($skipxxb = true) and (port.buyequip[$nearfig] = true)
		setvar $foundport false
	else
		setvar $foundport true
	end
end
setvar $checkedports[$nearfig] true
return

:findnearestrobport
setvar $bottom 1
setvar $top 1
setarray $checked sectors
if ($laststeal > 0)
	setvar $que[1] $laststeal
	setvar $checked[$laststeal] 1
else
	setvar $que[1] $player~current_sector
	setvar $checked[$player~current_sector] 1
end

:tryagain2
while ($bottom <= $top)

	setvar $focus $que[$bottom]

	getsectorparameter $focus "BUSTED" $isbusted
	if ($visitupgraded)
		setvar $isupped false
		setvar $upgradelimit 10000
		if (port.buyfuel[$focus] = false)
			if (port.percentfuel[$focus] <> 0)
				divide $currentfuel port.percentfuel[$focus]
			end
			if ($currentfuel > $upgradelimit)
				setvar $isupped true
			end
		end
		if (port.buyorg[$focus] = false)
			setvar $currentorg port.org[$focus]
			multiply $currentorg 100
			if (port.percentorg[$focus] <> 0)
				divide $currentorg port.percentorg[$focus]
			end
			if ($currentorg > $upgradelimit)
				setvar $isupped true
			end
		end

		if (port.buyequip[$focus] = false)
			setvar $currentequip port.equip[$focus]
			multiply $currentequip 100
			if (port.percentequip[$focus] <> 0)
				divide $currentequip port.percentequip[$focus]
			end
			if ($currentequip > $upgradelimit)
				setvar $isupped true
			end
		end
	end
	getsectorparameter $focus "FIGSEC" $isfigged
	if (($isfigged = true) and ((($empty_grid[$focus] <> true) and ((($checkedports[$focus] <> true) and (((port.exists[$focus] = true) and ((($isbusted <> true) and ((($focus <> $player~current_sector) and ((($focus <> $laststeal) and (((port.class[$focus] <> 0) and (((port.class[$focus] <> 8) and ((($visitupgraded = true) and ($isupped = true)) or ($visitupgraded = false)))))))))))))))))))

		setvar $nearfig $focus
		return
	else
		setvar $checked[$focus] 1
		setvar $nearfig 0
	end

	setvar $a 1
	while (sector.warps[$focus][$a] > 0)
		setvar $adjacent sector.warps[$focus][$a]

		if ($checked[$adjacent] = 0)

			setvar $checked[$adjacent] 1
			add $top 1
			setvar $que[$top] $adjacent
		end
		add $a 1
	end

	add $bottom 1
end
setvar $switchboard~message "Can't find a route to any other ports.*"
gosub :switchboard~switchboard
halt
return

:rob
killalltriggers
setvar $isbust false
gosub :player~quikstats
setvar $startinglocation $player~current_prompt

cuttext $player~alignment $neg_ck 1 1

striptext $player~alignment "-"
if (($player~alignment < 100) and ($neg_ck = "-"))
	setvar $switchboard~message "Need -100 Alignment Minimum*"
	gosub :switchboard~switchboard
	halt
elseif ($neg_ck <> "-")
	setvar $switchboard~message "Need -100 Alignment Minimum*"
	gosub :switchboard~switchboard
	halt
end
if ($pwarp = true)
	send "q q *"
	waiton "Command [TL"
end
send "pr * r"
settextlinetrigger valid :rob_continue "<R> Rob this Port"
settextlinetrigger notvalid :rob_not_valid "<Q> Quit, nevermind"
pause

:rob_continue
killtrigger notvalid
settextlinetrigger fake :rob_fake "Busted!"
settextlinetrigger mega :rob_ok "port has in excess of"
pause

:rob_fake
killalltriggers
setvar $isbust true
if ($pwarp = true)
	gosub :landingsub
end
setsectorparameter $player~current_sector "BUSTED" true
setvar $switchboard~message "Fake Busted*"
gosub :switchboard~switchboard
return

:rob_ok
killalltriggers

setprecision 8
if ($game~actual_rob_factor > 0)
	setvar $rob (($player~experience * 300) / $game~actual_rob_factor)
else
	setvar $rob ($game~rob_factor * $player~experience)
end
setprecision 0
# Truncate the final credit amount and send it as an integer.
multiply $rob 1
getword currentline $port_cash 11
striptext $port_cash ","
setvar $original_port_cash $port_cash
multiply $port_cash 10
divide $port_cash 9

if ($port_cash < $minimumport)
	echo "*Port has less than "&$minimumport&" credits on it.*"
	send "0*"
	setvar $rob 0
elseif ($port_cash >= $rob)
	send $rob "*"
elseif ($port_cash < $rob)
	setvar $rob $port_cash
	send $rob "*"
end
if ($port_cash < $minimumport)
	setvar $checkedports[$player~current_sector] true
	setvar $empty_grid[$player~current_sector] true
	write $no_credits_file $player~current_sector
end
settextlinetrigger port_empty :rob_suc "Maybe some other day, eh?"
settextlinetrigger mega_suc :rob_suc "Success!"
settextlinetrigger mega_bust :rob_bust "Busted!"
pause

:rob_bust
killalltriggers
setvar $isbust true
if ($pwarp = true)
	gosub :landingsub
end
setsectorparameter $player~current_sector "BUSTED" true
send "'<"&$subspace&">[Busted:"&$player~current_sector&"]<"&$subspace&">* "
return

:rob_ready_to_mega
killalltriggers
send "0*  "
if ($pwarp = true)
	gosub :landingsub
end
return

:rob_not_valid
killalltriggers
setvar $checkedports[$player~current_sector] true
setvar $empty_grid[$player~current_sector] true
write $no_credits_file $player~current_sector
setvar $rob 0
setvar $original_port_cash 0

:rob_suc
killalltriggers
if ($pwarp = true)
	send "l " $planet "* c t t " $rob "* "
end
if ($rob > $original_port_cash)
	setvar $checkedports[$player~current_sector] true
	setvar $empty_grid[$player~current_sector] true
	write $no_credits_file $player~current_sector
end
if ($rob > 0)
	setvar $laststeal $player~current_sector
	setvar $switchboard~message "Success! - " $rob " credits robbed*"
	gosub :switchboard~switchboard
end
return

:landingsub
send "l" $planet "*z  n  z  n  *  "
setvar $sucessfulcitadel false
setvar $sucessfulplanet false
settextlinetrigger noplanet :noplanet "There isn't a planet in this sector."
settextlinetrigger no_land :no_land "since it couldn't possibly stand"
settextlinetrigger planet :planet "Planet #"
settextlinetrigger wrongone :wrong_num "That planet is not in this sector."
pause

:noplanet
killtrigger no_land
killtrigger planet
killtrigger wrongone
setvar $switchboard~message "No Planet in Sector!*"
gosub :switchboard~switchboard
return

:no_land
killtrigger noplanet
killtrigger planet
killtrigger wrongone
setvar $switchboard~message "This ship cannot land!*"
gosub :switchboard~switchboard
return

:planet
getword currentline $pnum_ck 2
striptext $pnum_ck "#"
if ($pnum_ck <> $planet)
	killtrigger no_land
	killtrigger wrongone
	killtrigger no_planet
	send "q"
	goto :wrong_num
end
killtrigger noplanet
killtrigger no_land
killtrigger wrongone
settexttrigger wrong_num :wrong_num "That planet is not in this sector."
setstrigger planet :planet_prompt "Planet command"
pause

:wrong_num
killtrigger planet
send "**'{" $switchboard~bot_name "} - Incorrect Planet Number*"
return

:planet_prompt
killtrigger wrong_num
setvar $currentbotplanet $planet
savevar $currentbotplanet
send "c"
setstrigger build_cit :build_cit "Do you wish to construct one?"
setstrigger in_cit :in_cit "Citadel command"
settexttrigger nocitallowed :build_cit "Citadels are not allowed in FedSpace."
settexttrigger citnotbuiltyet :build_cit "Be patient, your Citadel is not yet finished."
pause

:build_cit
killtrigger in_cit
killtrigger nocitallowed
killtrigger build_cit
killtrigger citnotbuiltyet
setvar $sucessfulplanet true
send "n*"
setvar $startinglocation "Planet"
return

:in_cit
killtrigger in_cit
killtrigger nocitallowed
killtrigger build_cit
killtrigger citnotbuiltyet
setvar $sucessfulcitadel true
setvar $startinglocation "Citadel"
return

:getplanetinfo
gosub :planet~getplanetinfo
setvar $planet $planet~planet
setvar $player~current_sector $planet~current_sector
setvar $planetfuel $planet~planet_fuel
setvar $planetfuelmax $planet~planet_fuel_max
setvar $planetorg $planet~planet_organics
setvar $planetorgmax $planet~planet_organics_max
setvar $planetequip $planet~planet_equipment
setvar $planetequipmax $planet~planet_equipment_max
setvar $planetfig $planet~planet_fighters
setvar $planetfigmax $planet~planet_fighters_max
setvar $citadel $planet~citadel
setvar $citadelcredits $planet~citadel_credits
setvar $acannon $planet~atmosphere_cannon
setvar $scannon $planet~sector_cannon
return

:getinfo
gosub :player~getinfo
setvar $trader_name $player~trader_name
setvar $corpstring $player~corpstring
setvar $turns_per_warp $player~turns_per_warp
setvar $twarp_1_range $player~twarp_1_range
setvar $twarp_2_range $player~twarp_2_range
setvar $empty_holds $player~empty_holds
return

:swathoff
if ($swathoff = false)
	setstrigger swathison :swathison "Command [TL="
	setdelaytrigger swathisoff :swathisoff 2000
	pause

	:swathison
	killalltriggers
	setvar $swathoffmessage "Detected SWATH Autohaggle"
	setvar $swathoff false
	return

	:swathisoff
	killalltriggers
	setvar $swathoff true
end
return

:nofigatlocation
setsectorparameter $nearfig "FIGSEC" false
goto :tryagain2

:buydownfuel
setvar $upgrade false
killalltriggers
gosub :player~quikstats
send "q"
swaiton "Planet command (?"
gosub :getplanetinfo
send "c"
if ($upgrade)
	setvar $total_creds_needed (300 * 7000)
	if ($total_creds_needed > $player~credits)
		setvar $cashonhand $citadelcredits
		add $cashonhand $player~credits
		if ($cashonhand > $total_creds_needed)
			send "T T "&$player~credits&"* "
			send "T F "&$total_creds_needed&"* "
			setvar $player~credits $total_creds_needed
		end
	end
	send "q q *O 1"
	waiton ", 0 to quit)"
	getword currentline $upgradeamount 9
	striptext $upgradeamount "("
	send $upgradeamount&"* * *CR*Q"
	waiton "What sector is the port in? ["&$player~current_sector&"]"
	settextlinetrigger getfuel2 :fuelduring "Fuel Ore"
	pause

	:fuelduring
	killalltriggers
	getword currentline $totalportfuel 4
	waiton "<Computer deactivated>"
	gosub :player~quikstats
else
	send "q q *cr*q"
	waiton "Fuel Ore"
	getword currentline $totalportfuel 4
end
if (($planetfuelmax - $planetfuel) < $totalportfuel)
	setvar $turnstoempty (($planetfuelmax - $planetfuel) / $player~total_holds)
	setvar $isdone true
else
	setvar $turnstoempty ($totalportfuel / $player~total_holds)
end
setvar $total_creds_needed ($turnstoempty * ($player~total_holds * 35))
if ($player~credits < $total_creds_needed)
	gosub :getfuelcash
end
if ($player~credits < $total_creds_needed)
	gosub :landonplanetentercitadel
	return
end
setvar $creditsbefore $player~credits
if (($player~unlimitedgame = false) and (($player~turns - $turnstoempty) <= $bot~bot_turn_limit))
	setvar $turnstoolow true
	gosub :landonplanetentercitadel
	return
end
while ($turnstoempty > 1)
	setvar $creditsbefore $player~credits
	if ($turbo)
		send "P T * * l j"&#8&$planet&"*   t  n  l 1*  q * "
	else
		send "P T * * l j"&#8&$planet&"*   t  n  l 1*  q * /"
	end
	subtract $turnstoempty 1
	add $totalholds $player~total_holds
	if ($turbo <> true)
		waiton "Creds"
	end
end
gosub :player~quikstats
if (($player~turns < $bot~bot_turn_limit) and ($player~unlimitedgame = false))
	gosub :landonplanetentercitadel
	return
end
add $spentcredits ($creditsbefore - $player~credits)
gosub :landonplanetentercitadel
return

:landonplanetentercitadel
setvar $planet~planet $planet
gosub :planet~landonplanetentercitadel
setvar $planetfuel $planet~planetfuel
return

:getfuelcash
send "l " $planet "*   c t f"&$total_creds_needed&"*qq"
gosub :player~quikstats
return

# includes
include "source\include\switchboard.ts"
include "source\include\loadvars"
include "source\include\help"
include "source\include\planethaggle"
include "source\include\sector"
include "source\include\lsd"

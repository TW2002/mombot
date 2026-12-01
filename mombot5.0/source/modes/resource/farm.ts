gosub :loadvars~loadvars
loadvar $bot~bot_name
loadvar $farmsectors

gosub :help~initialize
setvar $help~help[1] $help~tab&"Visits sectors in list and farms the planets there."
setvar $help~help[2] $help~tab&"       "
setvar $help~help[3] $help~tab&"  Usage:  farm set {sector1} {sector2} {...}"
setvar $help~help[4] $help~tab&"  Usage:  farm remove {sector1} {sector2} {...}"
setvar $help~help[5] $help~tab&"  Usage:  farm list"
setvar $help~help[6] $help~tab&"  Usage:  farm clear"
setvar $help~help[7] $help~tab&"  Usage:  farm balance"
setvar $help~help[8] $help~tab&"  Usage:  farm autoset"
setvar $help~help[9] $help~tab&"  Usage:  farm fill {planets}/{all} {options} {amount}"
setvar $help~help[10] $help~tab&"  Usage:  farm "
setvar $help~help[11] $help~tab&"    "
setvar $help~help[12] $help~tab&"Examples:"
setvar $help~help[13] $help~tab&"       "
setvar $help~help[14] $help~tab&"  >farm set 1224 1925 3176     "
setvar $help~help[15] $help~tab&"  >farm     "
setvar $help~help[16] $help~tab&"  >farm fill 12 13 14     "
setvar $help~help[17] $help~tab&"  >farm fill all f 900000     "
setvar $help~help[18] $help~tab&"       "
setvar $help~help[19] $help~tab&"Modes:"
setvar $help~help[20] $help~tab&"       "
setvar $help~help[21] $help~tab&"   set - Adds sectors in the order entered into the farm set."
setvar $help~help[22] $help~tab&"   list - Lists all sectors in the farm set."
setvar $help~help[23] $help~tab&"   clear - Removes all sectors from the farm set."
setvar $help~help[24] $help~tab&"   balance - Attempts to balance colos on farm planets."
setvar $help~help[25] $help~tab&"   autoset - Automatically sets farm sectors."
setvar $help~help[26] $help~tab&"      "
setvar $help~help[27] $help~tab&"   Running farm with no options attempts to farm all products."
setvar $help~help[28] $help~tab&"   If you specify one or more options, only those will be farmed."
setvar $help~help[29] $help~tab&"   Planet numbers or 'all' specify planets to be filled."
setvar $help~help[30] $help~tab&"   With f/o/e, amount limits product farmed to each destination planet."
setvar $help~help[31] $help~tab&"       Product Options:"
setvar $help~help[32] $help~tab&"            {f}   - Farm fuel ore"
setvar $help~help[33] $help~tab&"            {o}   - Farm organics"
setvar $help~help[34] $help~tab&"            {e}   - Farm equipment"
setvar $help~help[35] $help~tab&"           {fc}   - Farm fuel ore colonists"
setvar $help~help[36] $help~tab&"           {oc}   - Farm organic colonists"
setvar $help~help[37] $help~tab&"           {ec}   - Farm equipment colonists"
setvar $help~help[38] $help~tab&"          {fig}   - Farm fighters"
setvar $help~help[39] $help~tab&"           {sh}   - Farm shields"
setvar $help~help[40] $help~tab&"   Travel skips sectors on your avoid list at startup."
gosub :help~helpfile

getwordpos $bot~user_command_line $pos "silent"
if ($pos > 0)
	setvar $silent true
else
	setvar $silent false
end

getwordpos $bot~parm1 $pos "clear"
if ($pos > 0)
	setvar $farmsectors ""
	savevar $farmsectors
	setvar $switchboard~message "Bot Farming Configuration has been cleared.*"
	gosub :switchboard~switchboard
	halt
end

getwordpos $bot~parm1 $pos "list"
if ($pos > 0)
	if ($farmsectors = "") or ($farmsectors = 0)
		setvar $switchboard~message "No sectors in farming list.*"
		gosub :switchboard~switchboard
		halt
	else
		setvar $switchboard~message "Farming List (In traveling order) *"&$farmsectors&"*"
		gosub :switchboard~switchboard
		halt
	end
end

getwordpos " "&$bot~parm1&" " $pos " set "
if ($pos > 0)
	goto :farm_set
end

getwordpos " "&$bot~parm1&" " $pos " add "
if ($pos > 0)
	goto :farm_set
end

getwordpos " "&$bot~parm1&" " $pos " autoset "
if ($pos > 0)
	goto :farm_autoset
end

getwordpos " "&$bot~parm1&" " $pos " remove "
if ($pos > 0)
	goto :farm_remove
end

getwordpos " "&$bot~parm1&" " $pos " delete "
if ($pos > 0)
	goto :farm_remove
end

gosub :player~quikstats
setvar $mysector $player~current_sector
setvar $startingprompt $player~current_prompt
getword $bot~user_command_line $isfill 1
setvar $farmfill_limit_active false
setvar $farmfill_product 0
setvar $farmfill_amount 0
setvar $farmfill_target 0

if ($player~current_prompt = "Citadel")
	send "q"
elseif ($player~current_prompt <> "Planet")
	setvar $switchboard~message "Planet Farmer must be run from on a planet.*"
	gosub :switchboard~switchboard
	halt
end
gosub :planet~getplanetinfo
setvar $startingplanet $planet~planet
send "q"
gosub :ship~getshipstats
gosub :sector~getavoids
setarray $farm_avoids sectors
setvar $farm_avoid_index 0
while ($farm_avoid_index < $sector~avoidcount)
	add $farm_avoid_index 1
	setvar $farm_avoid_sector $sector~avoids[$farm_avoid_index]
	isnumber $test $farm_avoid_sector
	if ($test = true) and ($farm_avoid_sector > 0) and ($farm_avoid_sector <= sectors)
		setvar $farm_avoids[$farm_avoid_sector] true
	end
end
send "l " & $startingplanet & "* c"
if ($farm_avoids[$mysector] = true)
	swaiton "Citadel command"
	setvar $switchboard~message "Starting sector "&$mysector&" is avoided; no farm travel started.*"
	gosub :switchboard~switchboard
	halt
end

getwordpos $bot~parm1 $pos "balance"
if ($pos > 0)
	if ($farmsectors = "") or ($farmsectors = 0)
		setvar $switchboard~message "No sectors in farming list.*"
		gosub :switchboard~switchboard
		halt
	else
		goto :balanceplanets
	end
end

if ($farmsectors = "") or ($farmsectors = 0)
	setvar $switchboard~message "No Farming Configuration, Please specify list.*"
	gosub :switchboard~switchboard
	halt
end

setvar $prodstofarm false

getwordpos " "&$bot~user_command_line&" " $pos " f "
if ($pos > 0)
	setvar $planet~emptyfuel true
	setvar $prodstofarm true
else
	setvar $planet~emptyfuel false
end

getwordpos " "&$bot~user_command_line&" " $pos " o "
if ($pos > 0)
	setvar $planet~emptyorganics true
	setvar $prodstofarm true
else
	setvar $planet~emptyorganics false
end

getwordpos " "&$bot~user_command_line&" " $pos " e "
if ($pos > 0)
	setvar $planet~emptyequipment true
	setvar $prodstofarm true
else
	setvar $planet~emptyequipment false
end

getwordpos " "&$bot~user_command_line&" " $pos " c1 "
getwordpos " "&$bot~user_command_line&" " $pos2 " fc "
if (($pos > 0) or ($pos2 > 0))
	setvar $planet~emptyfuelcolos true
	setvar $prodstofarm true
else
	setvar $planet~emptyfuelcolos false
end

getwordpos " "&$bot~user_command_line&" " $pos " c2 "
getwordpos " "&$bot~user_command_line&" " $pos2 " oc "
if (($pos > 0) or ($pos2 > 0))
	setvar $planet~emptyorgcolos true
	setvar $prodstofarm true
else
	setvar $planet~emptyorgcolos false
end

getwordpos " "&$bot~user_command_line&" " $pos " c3 "
getwordpos " "&$bot~user_command_line&" " $pos2 " ec "
if (($pos > 0) or ($pos2 > 0))
	setvar $planet~emptyequcolos true
	setvar $prodstofarm true
else
	setvar $planet~emptyequcolos false
end

getwordpos " "&$bot~user_command_line&" " $pos " fig "
getwordpos " "&$bot~user_command_line&" " $pos2 " figs "
if (($pos > 0) or ($pos2 > 0))
	setvar $planet~emptyfigs true
	setvar $prodstofarm true
	getwordpos " "&$bot~user_command_line&" " $pos " dump "
	if ($pos > 0)
		setvar $planet~dumpfigs true
	end
else
	setvar $planet~emptyfigs false
end

getwordpos " "&$bot~user_command_line&" " $pos " sh "
if ($pos > 0)
	setvar $planet~emptyshields true
	setvar $prodstofarm true
else
	setvar $planet~emptyshields false
end

if ($prodstofarm = false)
	setvar $planet~emptyfuel true
	setvar $planet~emptyorganics true
	setvar $planet~emptyequipment true
	setvar $planet~emptyfuelcolos false
	setvar $planet~emptyorgcolos false
	setvar $planet~emptyequcolos false
	setvar $planet~emptyfigs true
	setvar $planet~emptyshields false
	setvar $prodstofarm true
end
if ($isfill = "fill")
	gosub :parsefarmfillamount
end

setvar $farmfightersonly false
if ($planet~emptyfigs > 0) and ($planet~emptyfuel <= 0) and ($planet~emptyorganics <= 0) and ($planet~emptyequipment <= 0) and ($planet~emptyfuelcolos <= 0) and ($planet~emptyorgcolos <= 0) and ($planet~emptyequcolos <= 0) and ($planet~emptyshields <= 0)
	setvar $farmfightersonly true
end

logging off
setvar $planet~burstsize 1000

if ($player~planet_scanner = "No")
	setvar $switchboard~message "Planet Farmer must be run with a planet scanner.*"
	gosub :switchboard~switchboard
	halt
end

setarray $fillplanets SECTORS
setvar $fillplanets_count 0

if ($isfill = "fill")
	getword $bot~user_command_line $check 2
	if ($check = "all")
		send "qqq*"
		gosub :planet~countplanets
		setvar $j 0
		while ($j < $planet~planetcount)
			add $j 1
			add $fillplanets_count 1
			setvar $fillplanets[$fillplanets_count] $planet~planets[$j]
		end
		setvar $planet~planet $startingplanet
		gosub :planet~landonplanetentercitadel
	else
		setvar $i 2
		:planetlist_loop
		getword $bot~user_command_line $check $i
		if ($check <> "") and ($check > 0)
			add $fillplanets_count 1
			setvar $fillplanets[$fillplanets_count] $check
			add $i 1
			goto :planetlist_loop
		end
	end
else
	setvar $fillplanets[1] $startingplanet
	setvar $fillplanets_count 1
end

gosub :loadfarmsectorlist

setvar $relog_nocitadel 1
savevar $relog_nocitadel
setvar $strip~active true
setvar $strip~resume_requested false
setvar $planet~disconnected false
setvar $p 0
while ($p < $fillplanets_count)
	add $p 1
	setvar $planet~planettofill $fillplanets[$p]
	setvar $planet~skip_over_99 true
	send "qqq*"
	setvar $planet~planet $planet~planettofill
	setvar $planet~nocit true
	gosub :planet~landingsub
	if ($planet~successfulplanet = true)
		if ($farmfill_limit_active = true)
			gosub :farmfillinitdestination
		end
		setvar $switchboard~message "Farm is filling planet " $planet~planettofill ".*"
		gosub :switchboard~switchboard
		gosub :farmplanet
	end
end
goto :endfarmer

:parsefarmfillamount
setvar $farmfill_i 2
setvar $farmfill_check ""
while ($farmfill_check <> "%%%")
	getword $bot~user_command_line $farmfill_check $farmfill_i "%%%"
	if ($farmfill_check <> "%%%")
		if ($farmfill_check = "f") or ($farmfill_check = "o") or ($farmfill_check = "e")
			setvar $farmfill_next ($farmfill_i + 1)
			getword $bot~user_command_line $farmfill_amountcheck $farmfill_next
			isnumber $farmfill_test $farmfill_amountcheck
			if (($farmfill_test = true) and ($farmfill_amountcheck > 0))
				if ($farmfill_check = "f")
					setvar $farmfill_product 1
					setvar $planet~emptyfuel true
					setvar $planet~emptyorganics false
					setvar $planet~emptyequipment false
				elseif ($farmfill_check = "o")
					setvar $farmfill_product 2
					setvar $planet~emptyfuel false
					setvar $planet~emptyorganics true
					setvar $planet~emptyequipment false
				else
					setvar $farmfill_product 3
					setvar $planet~emptyfuel false
					setvar $planet~emptyorganics false
					setvar $planet~emptyequipment true
				end
				setvar $planet~emptyfuelcolos false
				setvar $planet~emptyorgcolos false
				setvar $planet~emptyequcolos false
				setvar $planet~emptyfigs false
				setvar $planet~emptyshields false
				setvar $farmfill_amount $farmfill_amountcheck
				setvar $farmfill_limit_active true
				setvar $farmfill_check "%%%"
			end
		end
	end
	add $farmfill_i 1
end
return

:farmfillinitdestination
gosub :planet~getplanetinfo
if ($farmfill_product = 1)
	setvar $farmfill_target ($planet~planet_fuel + $farmfill_amount)
	if (($planet~planet_fuel_max > 0) and ($farmfill_target > $planet~planet_fuel_max))
		setvar $farmfill_target $planet~planet_fuel_max
	end
elseif ($farmfill_product = 2)
	setvar $farmfill_target ($planet~planet_organics + $farmfill_amount)
	if (($planet~planet_organics_max > 0) and ($farmfill_target > $planet~planet_organics_max))
		setvar $farmfill_target $planet~planet_organics_max
	end
elseif ($farmfill_product = 3)
	setvar $farmfill_target ($planet~planet_equipment + $farmfill_amount)
	if (($planet~planet_equipment_max > 0) and ($farmfill_target > $planet~planet_equipment_max))
		setvar $farmfill_target $planet~planet_equipment_max
	end
else
	setvar $farmfill_target 0
end
return

#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
:farmplanet
#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
killalltriggers
setvar $farmplanetdone false
setvar $i 0

gosub :updatefarmlist

:tryagain
add $i 1
while ($i <= $farmsectorcount)
	setvar $tmpsec $farmsectorlist[$i]
	if (($farmsectors[$tmpsec][1] <= 0) or ($oretofill <= 0)) and (($farmsectors[$tmpsec][2] <= 0) or ($orgtofill <= 0)) and (($farmsectors[$tmpsec][3] <= 0) or ($equtofill <= 0)) and ($farmsectors[$tmpsec][4] = false)
		goto :tryagain
	end
	gosub :landstartingplanet
	gosub :farmproductroom
	setvar $tmpsec $farmsectorlist[$i]
	if (($farmsectors[$tmpsec][1] <= 0) or ($oretofill <= 0)) and (($farmsectors[$tmpsec][2] <= 0) or ($orgtofill <= 0)) and (($farmsectors[$tmpsec][3] <= 0) or ($equtofill <= 0)) and ($farmsectors[$tmpsec][4] = false)
		goto :tryagain
	end
	gosub :ensurecitadelforpwarp
	setvar $planet~warpto $farmsectorlist[$i]
	gosub :planet~pwarp
	if ($planet~pwarpsuccess = false)
		goto :tryagain
	end
	send "qqq**"

	gosub :planet~countplanets
	if ($planet~planetcount < 2)
		goto :tryagain
	end

	gosub :landstartingplanet

	gosub :player~currentprompt
	if ($player~current_prompt = "Citadel")
		send "q"
	end

	setvar $j 0
	:tryagain2
	add $j 1
	while ($j <= $planet~planetcount)
		setvar $planet~planettostrip $planet~planets[$j]
		if ($farmfightersonly = true)
			if ($planet~planettostrip <= 0) or ($planet~planettostrip = $planet~planettofill) or ($planet~planets[$j][3] <= ($ship~ship_fighters_max / 10))
				goto :tryagain2
			end
		end
		if ($planet~planettostrip > 0) and ($planet~planettostrip <= $farm_maxplanet)
			setvar $farm_list_index $farmplanetindex[$planet~planettostrip]
			if ($farm_list_index > 0)
				if (($planet~planetlist[$farm_list_index][8] <= 0) or ($oretofill <= 0)) and (($planet~planetlist[$farm_list_index][9] <= 0) or ($orgtofill <= 0)) and (($planet~planetlist[$farm_list_index][10] <= 0) or ($equtofill <= 0)) and ($planet~emptyfuelcolos = false) and ($planet~emptyorgcolos = false) and ($planet~emptyequcolos = false) and ($planet~emptyfigs = false) and ($planet~emptyshields = false)
					goto :tryagain2
				end
			end
		end
		:restrip
		if ($planet~planettostrip <> $planet~planettofill)
			setvar $strip~resume_requested false
			setvar $planet~disconnected false
			if ($farmfill_limit_active = true)
				gosub :farmstriplimited
			else
				gosub :planet~stripplanet
			end
			if ($strip~resume_requested = true) or ($planet~disconnected = true)
				gosub :farm_resume_after_disconnect
				goto :restrip
			end
		end
		gosub :landstartingplanet
		gosub :checkfull
		if ($farmretrystrip = true)
			goto :restrip
		end
		if ($farmplanetdone = true)
			goto :finishfarmplanet
		end
		add $j 1
	end
	add $i 1
end

:finishfarmplanet
gosub :player~currentprompt
if ($player~current_prompt = "Command")
	setvar $planet~planet $planet~planettofill			
	gosub :planet~landonplanetentercitadel
	if ($planet~successfulplanet = false)
		goto :endfarmer
	end
	gosub :player~currentprompt
elseif ($player~current_prompt = "Planet")
	send "c"
end
send "p "&$mysector&"  *y"
return

:landstartingplanet
gosub :player~currentprompt
if ($player~current_prompt = "Command")
	setvar $planet~planet $planet~planettofill
	setvar $planet~nocit true
	gosub :planet~landingsub
elseif ($player~current_prompt = "Citadel")
	send "q"
elseif ($player~current_prompt <> "Planet")
	setvar $switchboard~message "Unknown Prompt: "&$player~current_prompt&"*"
	gosub :switchboard~switchboard
	halt
end

gosub :planet~getplanetinfo
if ($planet~planet = $planet~planettofill)
	setvar $lspfailed false
	return
end

if ($lspfailed = false)
	setvar $lspfailed true
	send "qqq**"
	goto :landstartingplanet
else
	setvar $switchboard~message "Could not land on starting planet; halting farm run.*"
	gosub :switchboard~switchboard
	halt
end

#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
:updatefarmlist
#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
gosub :planet~getplanets
gosub :farmproductroom
# Track useful product categories per sector and index TL entries by planet number.
setarray $farmsectors sectors 4
setarray $farmsectorlist $sectorcount
setvar $farmsectorcount 0
setvar $farm_maxplanet 0
setvar $farm_list_index 0
while ($farm_list_index < $planet~planetlistcount)
	add $farm_list_index 1
	if ($planet~planetlist[$farm_list_index] > $farm_maxplanet)
		setvar $farm_maxplanet $planet~planetlist[$farm_list_index]
	end
end
if ($farm_maxplanet < 1)
	setvar $farm_maxplanet 1
end
setarray $farmplanetindex $farm_maxplanet
setvar $farm_list_index 0
:nextfarmplanet
while ($farm_list_index < $planet~planetlistcount)
	add $farm_list_index 1
	if ($planet~planetlist[$farm_list_index] < 1)
		goto :nextfarmplanet
	end
	setvar $farmplanetindex[$planet~planetlist[$farm_list_index]] $farm_list_index
	setvar $tmpsec $planet~planetlist[$farm_list_index][1]
	if ($tmpsec < 1) or ($tmpsec > sectors)
		goto :nextfarmplanet
	end
	if ($secindex[$tmpsec] = 0) or ($farm_avoids[$tmpsec] = true) or ($planet~planetlist[$farm_list_index] = $planet~planettofill)
		goto :nextfarmplanet
	end
	if ($planet~planetlist[$farm_list_index][8] > 0) and ($oretofill > 0)
		setvar $farmsectors[$tmpsec][1] true
	end
	if ($planet~planetlist[$farm_list_index][9] > 0) and ($orgtofill > 0)
		setvar $farmsectors[$tmpsec][2] true
	end
	if ($planet~planetlist[$farm_list_index][10] > 0) and ($equtofill > 0)
		setvar $farmsectors[$tmpsec][3] true
	end
	if (($planet~planetlist[$farm_list_index][5] > 0) and ($planet~emptyfuelcolos = true)) or (($planet~planetlist[$farm_list_index][6] > 0) and ($planet~emptyorgcolos = true)) or (($planet~planetlist[$farm_list_index][7] > 0) and ($planet~emptyequcolos = true)) or (($planet~planetlist[$farm_list_index][11] > 0) and ($planet~emptyfigs = true)) or (($planet~planetlist[$farm_list_index][4] > 0) and ($planet~emptyshields = true))
		setvar $farmsectors[$tmpsec][4] true
	end
	if ($farmsectors[$tmpsec] = 0) and (($farmsectors[$tmpsec][1] > 0) or ($farmsectors[$tmpsec][2] > 0) or ($farmsectors[$tmpsec][3] > 0) or ($farmsectors[$tmpsec][4] = true))
		setvar $farmsectors[$tmpsec] 1
		add $farmsectorcount 1
		setvar $farmsectorlist[$farmsectorcount] $tmpsec
	end
end
return

#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
:endfarmer
#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
killalltriggers
logging on
setvar $strip~active false
setvar $strip~resume_requested false
setvar $planet~disconnected false
setvar $relog_nocitadel 0
savevar $relog_nocitadel
gosub :player~currentprompt
if ($player~current_prompt = "Planet")
	send "c"
end
send "p "&$mysector&"  *ys* "
if ($planetisfull)
	setvar $switchboard~message "Farming Planet is full.  Ready to sell off the product!*"
	gosub :switchboard~switchboard
else
	setvar $switchboard~message "Farming run is complete.*"
	gosub :switchboard~switchboard
end
gosub :player~quikstats
if ($player~current_sector <> $mysector)
	setvar $switchboard~message "Could not make it back to starting sector!*"
	gosub :switchboard~switchboard
end
halt

#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
:balanceplanets
#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
gosub :planet~loadplanetcolos
gosub :loadfarmsectorlist
if ($sectorcount <= 0)
	setvar $switchboard~message "No sectors in farming list.*"
	gosub :switchboard~switchboard
	halt
end
if ($player~planet_scanner = "No")
	setvar $switchboard~message "Farm balance must be run with a planet scanner.*"
	gosub :switchboard~switchboard
	halt
end
send "q"
swaiton "Planet command"
gosub :planet~getplanetinfo
setvar $class $planet~planet_class
gosub :getplanetcolos
if ($f1 > 0) or ($o1 > 0) or ($e1 > 0)
	setvar $switchboard~message "Starting planet is overloaded; farm balance needs room on the starting planet.*"
	gosub :switchboard~switchboard
	halt
end
send "c"
swaiton "Citadel command"
logging off
setvar $relog_nocitadel 1
savevar $relog_nocitadel
setvar $balance_total_moved 0
setvar $balance_sector_index 0
while ($balance_sector_index < $sectorcount)
	add $balance_sector_index 1
	if ($farm_avoids[$sector[$balance_sector_index]] <> true)
		gosub :balance_land_start_citadel
		setvar $planet~warpto $sector[$balance_sector_index]
		gosub :planet~pwarp
		if ($planet~pwarpsuccess = true)
			send "qqq**"
			gosub :planet~countplanets
			if ($planet~planetcount > 1)
				gosub :balance_scan_sector
				gosub :balance_process_sector
			end
		else
			setvar $switchboard~message "Farm balance could not pwarp to sector "&$sector[$balance_sector_index]&"; skipping.*"
			gosub :switchboard~switchboard
		end
	end
end
gosub :balance_land_start_citadel
setvar $planet~warpto $mysector
gosub :planet~pwarp
gosub :balance_finish
setvar $switchboard~message "Farm balance complete. Moved "&$balance_total_moved&" colonists.*"
gosub :switchboard~switchboard
halt

:loadfarmsectorlist
setarray $sector sectors
setarray $secindex sectors
setvar $sectorcount 0
setvar $i 1
while ($i <= sectors)
	getword $farmsectors $check $i
	if ($check = "")
		return
	end
	isnumber $test $check
	if ($test)
		if ($check > 0) and ($check <= sectors)
			if ($check <> $mysector)
				add $sectorcount 1
				setvar $sector[$sectorcount] $check
				setvar $secindex[$check] 1
			end
		end
	end
	add $i 1
end
return

:balance_land_start_citadel
setvar $balance_land_id $startingplanet
gosub :balance_land_planet
if ($planet~successfulplanet <> true)
	setvar $switchboard~message "Unable to land on starting planet; halting farm balance.*"
	gosub :switchboard~switchboard
	halt
end
send "c"
swaiton "Citadel command"
return

:balance_land_planet
gosub :player~currentprompt
if ($player~current_prompt = "Citadel")
	send "q"
	swaiton "Planet command"
	send "q"
	swaiton "Command ["
elseif ($player~current_prompt = "Planet")
	send "q"
	swaiton "Command ["
end
setvar $planet~planet $balance_land_id
setvar $planet~nocit true
gosub :planet~landingsub
return

:balance_scan_sector
setvar $balance_planet_count 0
setvar $balance_start_index 0
setarray $balance_planet 200
setarray $balance_over 200 3
setarray $balance_room 200 3
setarray $balance_buffer_room 200 3
setarray $balance_target 200 3
setarray $balance_max 200 3
setvar $j 0
while ($j < $planet~planetcount)
	add $j 1
	setvar $balance_land_id $planet~planets[$j]
	gosub :balance_land_planet
	if ($planet~successfulplanet = true)
		gosub :planet~getplanetinfo
		add $balance_planet_count 1
		setvar $balance_current_index $balance_planet_count
		gosub :balance_record_current_planet
		send "q"
		swaiton "Command ["
	end
end
return

:balance_record_current_planet
setvar $balance_planet[$balance_current_index] $planet~planet
if ($planet~planet = $startingplanet)
	setvar $balance_start_index $balance_current_index
end
setvar $class $planet~planet_class
gosub :getcolosfromfile
gosub :getplanetcolos
gosub :balance_apply_computed_targets
gosub :balance_remember_current_class
setvar $balance_target[$balance_current_index][1] $fuelcolos
setvar $balance_target[$balance_current_index][2] $orgcolos
setvar $balance_target[$balance_current_index][3] $equcolos
setvar $balance_max[$balance_current_index][1] $fuelcolosmax
setvar $balance_max[$balance_current_index][2] $orgcolosmax
setvar $balance_max[$balance_current_index][3] $equcolosmax
setvar $balance_over[$balance_current_index][1] $f1
setvar $balance_over[$balance_current_index][2] $o1
setvar $balance_over[$balance_current_index][3] $e1
setvar $balance_cat 0
while ($balance_cat < 3)
	add $balance_cat 1
	if ($balance_target[$balance_current_index][$balance_cat] > 0) and ($planet~colo[$balance_cat] > $balance_target[$balance_current_index][$balance_cat])
		setvar $balance_target_over ($planet~colo[$balance_cat] - $balance_target[$balance_current_index][$balance_cat])
		if ($balance_target_over > $balance_over[$balance_current_index][$balance_cat])
			setvar $balance_over[$balance_current_index][$balance_cat] $balance_target_over
		end
	end
	setvar $balance_room[$balance_current_index][$balance_cat] ($balance_target[$balance_current_index][$balance_cat] - $planet~colo[$balance_cat])
	if ($balance_room[$balance_current_index][$balance_cat] < 0)
		setvar $balance_room[$balance_current_index][$balance_cat] 0
	end
	if ($planet~planet = $startingplanet)
		setvar $balance_buffer_room[$balance_current_index][$balance_cat] ($balance_max[$balance_current_index][$balance_cat] - $planet~colo[$balance_cat])
		if ($balance_buffer_room[$balance_current_index][$balance_cat] < 0)
			setvar $balance_buffer_room[$balance_current_index][$balance_cat] 0
		end
	else
		setvar $balance_buffer_room[$balance_current_index][$balance_cat] 0
	end
end
return

:balance_apply_computed_targets
if ($planet~fuelcolos > 0)
	setvar $fuelcolosmax $planet~fuelcolos
	setvar $colo_max $fuelcolosmax
	gosub :targetfrommax
	setvar $fuelcolos $colo_target
end
if ($planet~orgcolos > 0)
	setvar $orgcolosmax $planet~orgcolos
	setvar $colo_max $orgcolosmax
	gosub :targetfrommax
	setvar $orgcolos $colo_target
end
if ($planet~equcolos > 0)
	setvar $equcolosmax $planet~equcolos
	setvar $colo_max $equcolosmax
	gosub :targetfrommax
	setvar $equcolos $colo_target
end
return

:balance_remember_current_class
if ($fuelcolosmax <= 0) and ($orgcolosmax <= 0) and ($equcolosmax <= 0)
	return
end
setvar $remember_index 0
setvar $remember_i 0
while ($remember_i < $planet~planet_colos_count)
	add $remember_i 1
	if ($planet~planet_colos[$remember_i] = $class)
		setvar $remember_index $remember_i
	end
end
if ($remember_index = 0)
	add $planet~planet_colos_count 1
	setvar $remember_index $planet~planet_colos_count
	setvar $planet~planet_colos[$remember_index] $class
end
if ($fuelcolosmax > 0)
	setvar $planet~planet_colos[$remember_index][1] $fuelcolosmax
end
if ($orgcolosmax > 0)
	setvar $planet~planet_colos[$remember_index][2] $orgcolosmax
end
if ($equcolosmax > 0)
	setvar $planet~planet_colos[$remember_index][3] $equcolosmax
end
return

:balance_process_sector
if ($balance_start_index > 0)
	setvar $balance_source_index $balance_start_index
	gosub :balance_move_source_to_sector_room
end
setvar $balance_source_index 0
while ($balance_source_index < $balance_planet_count)
	add $balance_source_index 1
	if ($balance_source_index <> $balance_start_index)
		gosub :balance_move_source_to_sector_room
	end
end
if ($balance_start_index > 0)
	setvar $balance_source_index 0
	while ($balance_source_index < $balance_planet_count)
		add $balance_source_index 1
		if ($balance_source_index <> $balance_start_index)
			gosub :balance_move_source_to_start
		end
	end
end
return

:balance_move_source_to_sector_room
setvar $balance_source_category 0
while ($balance_source_category < 3)
	add $balance_source_category 1
	setvar $balance_remaining $balance_over[$balance_source_index][$balance_source_category]
	while ($balance_remaining > 0)
		gosub :balance_find_sector_room
		if ($balance_dest_index <= 0)
			setvar $balance_remaining 0
		else
			setvar $balance_dest_is_buffer false
			gosub :balance_move_found_amount
			setvar $balance_remaining $balance_over[$balance_source_index][$balance_source_category]
		end
	end
end
return

:balance_move_source_to_start
setvar $balance_source_category 0
while ($balance_source_category < 3)
	add $balance_source_category 1
	setvar $balance_remaining $balance_over[$balance_source_index][$balance_source_category]
	while ($balance_remaining > 0)
		gosub :balance_find_start_room
		if ($balance_dest_index <= 0)
			setvar $balance_remaining 0
		else
			setvar $balance_dest_is_buffer true
			gosub :balance_move_found_amount
			setvar $balance_remaining $balance_over[$balance_source_index][$balance_source_category]
		end
	end
end
return

:balance_find_sector_room
setvar $balance_dest_index 0
setvar $balance_dest_category 0
setvar $balance_dest_room 0
setvar $balance_find_index 0
while ($balance_find_index < $balance_planet_count)
	add $balance_find_index 1
	if ($balance_find_index <> $balance_start_index)
		setvar $balance_find_cat 0
		while ($balance_find_cat < 3)
			add $balance_find_cat 1
			if ($balance_room[$balance_find_index][$balance_find_cat] > 0)
				if ($balance_find_index <> $balance_source_index) or ($balance_find_cat <> $balance_source_category)
					setvar $balance_dest_index $balance_find_index
					setvar $balance_dest_category $balance_find_cat
					setvar $balance_dest_room $balance_room[$balance_find_index][$balance_find_cat]
					return
				end
			end
		end
	end
end
return

:balance_find_start_room
setvar $balance_dest_index 0
setvar $balance_dest_category 0
setvar $balance_dest_room 0
if ($balance_start_index <= 0)
	return
end
setvar $balance_find_cat 0
while ($balance_find_cat < 3)
	add $balance_find_cat 1
	if ($balance_buffer_room[$balance_start_index][$balance_find_cat] > 0)
		setvar $balance_dest_index $balance_start_index
		setvar $balance_dest_category $balance_find_cat
		setvar $balance_dest_room $balance_buffer_room[$balance_start_index][$balance_find_cat]
		return
	end
end
return

:balance_move_found_amount
setvar $balance_move_amount $balance_over[$balance_source_index][$balance_source_category]
if ($balance_move_amount > $balance_dest_room)
	setvar $balance_move_amount $balance_dest_room
end
if ($balance_move_amount <= 0)
	return
end
setvar $balance_source_planet $balance_planet[$balance_source_index]
setvar $balance_dest_planet $balance_planet[$balance_dest_index]
gosub :balance_move_colos
if ($balance_move_success = true)
	subtract $balance_over[$balance_source_index][$balance_source_category] $balance_move_amount
	if ($balance_over[$balance_source_index][$balance_source_category] < 0)
		setvar $balance_over[$balance_source_index][$balance_source_category] 0
	end
	if ($balance_dest_is_buffer = true)
		subtract $balance_buffer_room[$balance_dest_index][$balance_dest_category] $balance_move_amount
		if ($balance_buffer_room[$balance_dest_index][$balance_dest_category] < 0)
			setvar $balance_buffer_room[$balance_dest_index][$balance_dest_category] 0
		end
		if ($balance_room[$balance_dest_index][$balance_dest_category] > 0)
			subtract $balance_room[$balance_dest_index][$balance_dest_category] $balance_move_amount
			if ($balance_room[$balance_dest_index][$balance_dest_category] < 0)
				setvar $balance_room[$balance_dest_index][$balance_dest_category] 0
			end
		end
	else
		subtract $balance_room[$balance_dest_index][$balance_dest_category] $balance_move_amount
		if ($balance_room[$balance_dest_index][$balance_dest_category] < 0)
			setvar $balance_room[$balance_dest_index][$balance_dest_category] 0
		end
	end
	if ($balance_source_index = $balance_start_index)
		add $balance_buffer_room[$balance_source_index][$balance_source_category] $balance_move_amount
	end
	add $balance_total_moved $balance_move_amount
else
	setvar $balance_over[$balance_source_index][$balance_source_category] 0
end
return

:balance_move_colos
setvar $balance_move_success false
if ($balance_source_planet = $balance_dest_planet) and ($balance_source_category = $balance_dest_category)
	return
end
if ($balance_move_amount <= 0)
	return
end
setvar $balance_land_id $balance_source_planet
gosub :balance_land_planet
if ($planet~successfulplanet <> true)
	return
end
if ($balance_source_planet = $balance_dest_planet)
	gosub :balance_move_colos_same_planet
	return
end
gosub :balance_move_colos_between_planets
return

:balance_move_colos_same_planet
killalltriggers
settextlinetrigger balance_same_success :balance_same_success "The Colonists drop what they were doing"
settextlinetrigger balance_same_failed :balance_same_failed "You don't have that many"
setstrigger balance_same_prompt :balance_same_failed "Planet command"
send "pn"&$balance_source_category&$balance_move_amount&"*"&$balance_dest_category
pause

:balance_same_success
killalltriggers
swaiton "Planet command"
setvar $balance_move_success true
return

:balance_same_failed
killalltriggers
setvar $balance_move_success false
return

:balance_move_colos_between_planets
gosub :player~quikstats
gosub :balance_check_empty_holds
if ($balance_empty_holds <= 0)
	gosub :balance_empty_ship_holds
end
if ($balance_empty_holds <= 0)
	return
end
gosub :balance_leave_to_command
setvar $balance_move_left $balance_move_amount
setvar $balance_burst_count 0
while ($balance_move_left > 0)
	setvar $balance_get $balance_empty_holds
	if ($balance_get > $balance_move_left)
		setvar $balance_get $balance_move_left
	end
	send "l"&$balance_source_planet&"*snt"&$balance_source_category&$balance_get&"*q l"&$balance_dest_planet&"*snl"&$balance_dest_category&$balance_get&"*q "
	subtract $balance_move_left $balance_get
	add $balance_burst_count 1
	if ($balance_burst_count >= 100)
		send "@"
		waiton "Average Interval Lag"
		setvar $balance_burst_count 0
	end
end
send "@"
waiton "Average Interval Lag"
setvar $balance_move_success true
return

:balance_check_empty_holds
setvar $balance_empty_holds ($player~total_holds - $player~ore_holds - $player~organic_holds - $player~equipment_holds - $player~colonist_holds)
if ($balance_empty_holds < 0)
	setvar $balance_empty_holds 0
end
return

:balance_empty_ship_holds
gosub :player~currentprompt
if ($player~current_prompt = "Command")
	send "jy"
	swaiton "Command ["
elseif ($player~current_prompt = "Citadel")
	send "q"
	swaiton "Planet command"
	gosub :balance_unload_holds_to_planet
elseif ($player~current_prompt = "Planet")
	gosub :balance_unload_holds_to_planet
else
	setvar $balance_land_id $balance_source_planet
	gosub :balance_land_planet
	if ($planet~successfulplanet <> true)
		return
	end
	gosub :balance_unload_holds_to_planet
end
gosub :player~quikstats
gosub :balance_check_empty_holds
return

:balance_unload_holds_to_planet
send "tnl1*"
swaiton "Planet command"
send "tnl2*"
swaiton "Planet command"
send "tnl3*"
swaiton "Planet command"
return

:balance_leave_to_command
gosub :player~currentprompt
if ($player~current_prompt = "Citadel")
	send "q"
	swaiton "Planet command"
	send "q"
	swaiton "Command ["
elseif ($player~current_prompt = "Planet")
	send "q"
	swaiton "Command ["
end
return

:balance_finish
killalltriggers
logging on
setvar $relog_nocitadel 0
savevar $relog_nocitadel
return

#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
:getcolosfromfile
#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
setvar $i 0
setvar $fuelcolos 0
setvar $orgcolos 0
setvar $equcolos 0
setvar $fuelcolosmax 0
setvar $orgcolosmax 0
setvar $equcolosmax 0
while ($i < $planet~planet_colos_count)
	add $i 1
	setvar $tmpclass $planet~planet_colos[$i]
	if ($tmpclass = $class)
		if ($planet~planet_colos[$i][1] > 0)
			setvar $fuelcolosmax $planet~planet_colos[$i][1]
			setvar $colo_max $fuelcolosmax
			gosub :targetfrommax
			setvar $fuelcolos $colo_target
		end
		if ($planet~planet_colos[$i][2] > 0)
			setvar $orgcolosmax $planet~planet_colos[$i][2]
			setvar $colo_max $orgcolosmax
			gosub :targetfrommax
			setvar $orgcolos $colo_target
		end
		if ($planet~planet_colos[$i][3] > 0)
			setvar $equcolosmax $planet~planet_colos[$i][3]
			setvar $colo_max $equcolosmax
			gosub :targetfrommax
			setvar $equcolos $colo_target
		end
		#echo "*Class: "&$class&"  Fuel Colos: "&$fuelcolos&"  Org Colos: "&$orgcolos&"  Equ Colos: "&$equcolos&"*"
	end
end
return

:targetfrommax
setvar $colo_target 0
if ($colo_max > 0)
	setprecision 0
	if ($colo_max < 250000)
		setvar $colo_target ($colo_max * 0.8)
	else
		setvar $colo_target ($colo_max * 0.9)
	end
	round $colo_target 0
end
return

#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
:getplanetcolos
#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
killalltriggers
if (($planet~prod[1] * $planet~rate[1]) < $planet~colo[1])
	setprecision 5
	setvar $fuelmax (($planet~prod[1] + ($planet~colo[1] / $planet~rate[1])) / 2)
	setvar $planet~fuelcolos (($planet~colo[1] + ($planet~prod[1] * $planet~rate[1])) / 2)
	setvar $colo_target $planet~fuelcolos
	gosub :snapcolotarget
	setvar $planet~fuelcolos $colo_target
	if ($planet~fuelcolos < 250000)
		setvar $f1 ($planet~colo[1] - ($planet~fuelcolos * 0.8))
	else
		setvar $f1 ($planet~colo[1] - ($planet~fuelcolos * 0.9))
	end
else
	setvar $fuelmax 0
	setvar $planet~fuelcolos 0
	setvar $f1 0
end
if (($planet~prod[2] * $planet~rate[2]) < $planet~colo[2])
	setprecision 5
	setvar $orgmax (($planet~prod[2] + ($planet~colo[2] / $planet~rate[2])) / 2)
	setvar $planet~orgcolos (($planet~colo[2] + ($planet~prod[2] * $planet~rate[2])) / 2)
	setvar $colo_target $planet~orgcolos
	gosub :snapcolotarget
	setvar $planet~orgcolos $colo_target
	if ($planet~orgcolos < 250000)
		setvar $o1 ($planet~colo[2] - ($planet~orgcolos * 0.8))
	else
		setvar $o1 ($planet~colo[2] - ($planet~orgcolos * 0.9))
	end
else
	setvar $orgmax 0
	setvar $planet~orgcolos 0
	setvar $o1 0
end
if (($planet~prod[3] * $planet~rate[3]) < $planet~colo[3])
	setprecision 5
	setvar $equmax (($planet~prod[3] + ($planet~colo[3] / $planet~rate[3])) / 2)
	setvar $planet~equcolos (($planet~colo[3] + ($planet~prod[3] * $planet~rate[3])) / 2)
	setvar $colo_target $planet~equcolos
	gosub :snapcolotarget
	setvar $planet~equcolos $colo_target
	if ($planet~equcolos < 250000)
		setvar $e1 ($planet~colo[3] - ($planet~equcolos * 0.8))
	else
		setvar $e1 ($planet~colo[3] - ($planet~equcolos * 0.9))
	end
else
	setvar $equmax 0
	setvar $planet~equcolos 0
	setvar $e1 0
end
setprecision 0
gosub :planet~updateplanetcolos
#echo "**fuelmax: "&$fuelmax&"(remove: "&$f1&")  orgmax: "&$orgmax&"(remove: "&$o1&")  equmax: "&$equmax&"(remove: "&$e1&")	**"
return

#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
:snapcolotarget
#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
setprecision 0
round $colo_target 0
if ($colo_target > 0)
	add $colo_target 500
	setvar $colo_target ($colo_target / 1000)
	setvar $colo_target ($colo_target * 1000)
end
return

#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
:farm_set
#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
gosub :loadfarmsectorlist
setvar $i 2
setvar $newfarmlist ""
setvar $sectorsadded 0
setvar $check ""
while ($check <> "%%%")
	getword $bot~user_command_line $check $i "%%%"
	if ($check <> "%%%")
		isnumber $test $check
		if ($test)
			if ($check > 0) and ($check <= sectors) and ($check > 10)
				setvar $farmsec $check
				gosub :addtofarmlist
			end
		end
	end
	add $i 1
end

setvar $switchboard~message ""&$sectorsadded&" Sectors added to Bot Farming Configuration.*"
gosub :switchboard~switchboard
halt

#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
:farm_autoset
#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
setvar $farmsectors ""
setvar $mysector currentsector
setarray $secadded sectors
if ($planet~planetlistcount < 1)
	gosub :planet~getplanets
end
setvar $i 0
:donextplanet
while ($i < $planet~planetlistcount)
	add $i 1
	setvar $farmsec $planet~planetlist[$i][1]
	if ($farmsec < 11) or ($farmsec > sectors) or ($farmsec = $mysector)
		goto :donextplanet
	end
	if ($planet~planetlist[$i][5] < 1) and ($planet~planetlist[$i][6] < 1) and ($planet~planetlist[$i][7] < 1)
		goto :donextplanet
	end
	if ($secadded[$farmsec] = 1)
		goto :donextplanet
	end
	setvar $secadded[$farmsec] 1
	if ($farmsectors = "")
		setvar $farmsectors $farmsec
	else
		setvar $farmsectors $farmsectors&" "&$farmsec
	end
	add $sectorsadded 1
end
savevar $farmsectors
setvar $switchboard~message ""&$sectorsadded&" Sectors added to Bot Farming Configuration.*"
gosub :switchboard~switchboard
halt

#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
:farm_remove
#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
gosub :loadfarmsectorlist
if ($farmsectors = "") or ($sectorcount <= 0)
	setvar $switchboard~message "No sectors in farming list.*"
	gosub :switchboard~switchboard
	halt
end
setvar $i 2
setvar $newfarmlist ""
setvar $sectorsremoved 0
setvar $check ""
while ($check <> "%%%")
	getword $bot~user_command_line $check $i "%%%"
	if ($check <> "%%%")
		isnumber $test $check
		if ($test)
			if ($check > 0) and ($check <= sectors)
				setvar $farmsec $check
				gosub :removefromlist
			end
		end
	end
	add $i 1
end

setvar $switchboard~message ""&$sectorsremoved&" Sectors removed from Bot Farming Configuration.*"
gosub :switchboard~switchboard
halt

#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
:addtofarmlist
#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
if ($farmsec = "") or ($farmsec = 0) or ($farmsec > sectors) or ($farmsec < 11)
	setvar $switchboard~message "Invalid sector number to add to farm list.*"
	gosub :switchboard~switchboard
	halt
end
setvar $c 0
while ($c < $sectorcount)
	add $c 1
	if ($sector[$c] = $farmsec)
		setvar $switchboard~message "Sector "&$farmsec&" is already in the farm list.*"
		gosub :switchboard~switchboard
		return
	end
end
if ($farmsectors = "") or ($farmsectors = 0)
	setvar $farmsectors $farmsec
else
	setvar $farmsectors $farmsectors&" "&$farmsec
end
add $sectorsadded 1
add $sectorcount 1
setvar $sector[$sectorcount] $farmsec
savevar $farmsectors
return

#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
:removefromlist
#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
setvar $c 0
setvar $d 0
setvar $newfarmlist ""
while ($c < $sectorcount)
	add $c 1
	if ($sector[$c] = $farmsec)
		add $sectorsremoved 1
	else
		if ($d = 0)
			setvar $newfarmlist $sector[$c]
		else
			setvar $newfarmlist $newfarmlist&" "&$sector[$c]
		end
		add $d 1
	end
end
setvar $farmsectors $newfarmlist
setvar $sectorcount $d
savevar $farmsectors
return

:farmfillremaining
if ($farmfill_product = 1)
	setvar $farmfill_remaining ($farmfill_target - $planet~planet_fuel)
elseif ($farmfill_product = 2)
	setvar $farmfill_remaining ($farmfill_target - $planet~planet_organics)
elseif ($farmfill_product = 3)
	setvar $farmfill_remaining ($farmfill_target - $planet~planet_equipment)
else
	setvar $farmfill_remaining 0
end
if ($farmfill_remaining < 0)
	setvar $farmfill_remaining 0
end
return

:farmstriplimited
killalltriggers
setvar $farmstrip_destplanet $planet~planettofill
gosub :player~currentprompt
if ($player~current_prompt = "Citadel")
	send "q"
	swaiton "Planet command"
elseif ($player~current_prompt = "Command")
	setvar $planet~planet $farmstrip_destplanet
	setvar $planet~nocit true
	gosub :planet~landingsub
elseif ($player~current_prompt <> "Planet")
	setvar $switchboard~message "Unknown Prompt: "&$player~current_prompt&"*"
	gosub :switchboard~switchboard
	halt
end
gosub :planet~getplanetinfo
gosub :farmfillremaining
if ($farmfill_remaining <= 0)
	return
end
send "q"
swaiton "Command ["
send "l "&$planet~planettostrip&"*   "
gosub :planet~getplanetinfo
if ($farmfill_product = 1)
	setvar $amount_to_strip $planet~planet_fuel
elseif ($farmfill_product = 2)
	setvar $amount_to_strip $planet~planet_organics
elseif ($farmfill_product = 3)
	setvar $amount_to_strip $planet~planet_equipment
else
	setvar $amount_to_strip 0
end
if ($amount_to_strip > $farmfill_remaining)
	setvar $amount_to_strip $farmfill_remaining
end
if ($amount_to_strip > 0)
	setvar $planet~planettofill $farmstrip_destplanet
	setvar $planet~category $farmfill_product
	setvar $category $farmfill_product
	setvar $planet~type "t"
	setvar $type "t"
	setvar $planet~moveholds 0
	setvar $planet~moveextra 0
	setvar $planet~moveamount $amount_to_strip
	gosub :planet~moveproduct
	if ($strip~resume_requested = true) or ($planet~disconnected = true)
		return
	end
	if ($planet~movesuccess = false)
		setvar $switchboard~message "Failed to move product, halting.*"
		gosub :switchboard~switchboard
		halt
	end
end
send "q"
swaiton "Command ["
setvar $planet~planet $farmstrip_destplanet
setvar $planet~nocit true
gosub :planet~landingsub
return

:farm_resume_after_disconnect
killalltriggers
setvar $farm~relog_settled false
setvar $farm~recovery_attempts 0
echo "**[Farm] Disconnected - waiting for relog before resuming current planet.**"

:farm_wait_connected
if (connected <> true)
	setdelaytrigger farmwaitconnected :farm_wait_connected 3000
	pause
end

:farm_wait_relog
killtrigger farmwaitrelog
setvar $farm~relog_active false
listactivescripts $farm~scripts
setvar $farm~script_i 1
while ($farm~script_i <= $farm~scripts)
	setvar $farm~script_name $farm~scripts[$farm~script_i]
	lowercase $farm~script_name
	getwordpos $farm~script_name $farm~pos "relog.cts"
	if ($farm~pos > 0)
		setvar $farm~relog_active true
	end
	add $farm~script_i 1
end
if ($farm~relog_active = true)
	setdelaytrigger farmwaitrelog :farm_wait_relog 250
	pause
end
if ($farm~relog_settled = false)
	setvar $farm~relog_settled true
	setdelaytrigger farmwaitrelog :farm_wait_relog 250
	pause
end

:farm_restore_planet
gosub :killfarmrestoretriggers
add $farm~recovery_attempts 1
settexttrigger farmrestoreprompt :farm_restore_prompt #145&#8
setdelaytrigger farmrestoretimeout :farm_restore_timeout 3000
send #145
pause

:farm_restore_prompt
gosub :killfarmrestoretriggers
gosub :player~parse_current_prompt_line
if ($player~current_prompt = "Command")
	goto :farm_restore_command
elseif ($player~current_prompt = "Planet")
	goto :farm_restore_planet_prompt
elseif ($player~current_prompt = "Citadel")
	goto :farm_restore_citadel
elseif ($player~current_prompt = "Computer")
	goto :farm_restore_computer
elseif ($player~current_prompt = "Qcannon")
	goto :farm_restore_qcannon
end
goto :farm_restore_timeout

:farm_restore_command
gosub :killfarmrestoretriggers
setvar $planet~planet $planet~planettofill
setvar $planet~nocit true
gosub :planet~landingsub
if ($planet~successfulplanet = false)
	goto :farm_restore_timeout
end
goto :farm_restore_ready

:farm_restore_citadel
gosub :killfarmrestoretriggers
send "q"
swaiton "Planet command"
goto :farm_restore_ready

:farm_restore_computer
gosub :killfarmrestoretriggers
send "q"
swaiton "Command ["
goto :farm_restore_planet

:farm_restore_qcannon
gosub :killfarmrestoretriggers
send "q"
swaiton "Citadel command"
send "q"
swaiton "Planet command"
goto :farm_restore_ready

:farm_restore_planet_prompt
gosub :killfarmrestoretriggers

:farm_restore_ready
gosub :planet~getplanetinfo
if ($planet~planet <> $planet~planettofill)
	send "q"
	swaiton "Command ["
	if ($farm~recovery_attempts < 5)
		goto :farm_restore_planet
	end
	setvar $switchboard~message "Could not restore farming planet "&$planet~planettofill&" after relog; halting farm run.*"
	gosub :switchboard~switchboard
	halt
end
gosub :player~quikstats
setvar $farm~recovery_cargo ($player~ore_holds + $player~organic_holds + $player~equipment_holds + $player~colonist_holds)
if ($farm~recovery_cargo > 0)
	if ($player~ore_holds > 0)
		send "tnl1*"
		swaiton "Planet command"
	end
	if ($player~organic_holds > 0)
		send "tnl2*"
		swaiton "Planet command"
	end
	if ($player~equipment_holds > 0)
		send "tnl3*"
		swaiton "Planet command"
	end
	if ($player~colonist_holds > 0) and ($planet~category >= 1) and ($planet~category <= 3)
		send "snl"&$planet~category&"*"
		swaiton "Planet command"
	end
	gosub :player~quikstats
	setvar $farm~recovery_cargo ($player~ore_holds + $player~organic_holds + $player~equipment_holds + $player~colonist_holds)
	if ($farm~recovery_cargo > 0)
		send "q"
		swaiton "Command ["
		setvar $planet~planet $planet~planettostrip
		setvar $planet~nocit true
		gosub :planet~landingsub
		if ($planet~successfulplanet = false)
			setvar $switchboard~message "Could not return in-transit cargo to planet "&$planet~planettostrip&" after relog; halting farm run.*"
			gosub :switchboard~switchboard
			halt
		end
		if ($player~ore_holds > 0)
			send "tnl1*"
			swaiton "Planet command"
		end
		if ($player~organic_holds > 0)
			send "tnl2*"
			swaiton "Planet command"
		end
		if ($player~equipment_holds > 0)
			send "tnl3*"
			swaiton "Planet command"
		end
		if ($player~colonist_holds > 0) and ($planet~category >= 1) and ($planet~category <= 3)
			send "snl"&$planet~category&"*"
			swaiton "Planet command"
		end
		gosub :player~quikstats
		setvar $farm~recovery_cargo ($player~ore_holds + $player~organic_holds + $player~equipment_holds + $player~colonist_holds)
		if ($farm~recovery_cargo > 0)
			setvar $switchboard~message "Could not safely unload in-transit cargo after relog; halting farm run without jettisoning it.*"
			gosub :switchboard~switchboard
			halt
		end
		send "q"
		swaiton "Command ["
		setvar $planet~planet $planet~planettofill
		setvar $planet~nocit true
		gosub :planet~landingsub
		if ($planet~successfulplanet = false)
			setvar $switchboard~message "Could not return to farming planet "&$planet~planettofill&" after preserving in-transit cargo; halting farm run.*"
			gosub :switchboard~switchboard
			halt
		end
	end
end
setvar $planet~disconnected false
setvar $strip~resume_requested false
echo "**[Farm] Recovered - retrying planet "&$planet~planettostrip&".**"
return

:farm_restore_timeout
gosub :killfarmrestoretriggers
if (connected <> true)
	goto :farm_wait_connected
end
if ($farm~recovery_attempts < 5)
	setdelaytrigger farmretryrestore :farm_restore_planet 500
	pause
end
setvar $switchboard~message "Could not restore farming planet after relog; halting farm run.*"
gosub :switchboard~switchboard
halt

:killfarmrestoretriggers
killtrigger farmrestoreprompt
killtrigger farmrestoretimeout
killtrigger farmretryrestore
return
		
#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
:farmproductroom
#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
if ($planet~emptyfuel > 0)
	if (($farmfill_limit_active = true) and ($farmfill_product = 1))
		setvar $oretofill ($farmfill_target - $planet~planet_fuel)
		if ($oretofill < 0)
			setvar $oretofill 0
		end
	else
		setvar $oretofill ($planet~planet_fuel_max - $planet~planet_fuel)
		if ($planet~planet_fuel_max > 0) and (($planet~planet_fuel * 100) > ($planet~planet_fuel_max * 99))
			setvar $oretofill 0
		elseif ($oretofill < $player~total_holds)
			setvar $oretofill 0
		end
	end
else
	setvar $oretofill 0
end
if ($planet~emptyorganics > 0)
	if (($farmfill_limit_active = true) and ($farmfill_product = 2))
		setvar $orgtofill ($farmfill_target - $planet~planet_organics)
		if ($orgtofill < 0)
			setvar $orgtofill 0
		end
	else
		setvar $orgtofill ($planet~planet_organics_max - $planet~planet_organics)
		if ($planet~planet_organics_max > 0) and (($planet~planet_organics * 100) > ($planet~planet_organics_max * 99))
			setvar $orgtofill 0
		elseif ($orgtofill < $player~total_holds)
			setvar $orgtofill 0
		end
	end
else
	setvar $orgtofill 0
end
if ($planet~emptyequipment > 0)
	if (($farmfill_limit_active = true) and ($farmfill_product = 3))
		setvar $equtofill ($farmfill_target - $planet~planet_equipment)
		if ($equtofill < 0)
			setvar $equtofill 0
		end
	else
		setvar $equtofill ($planet~planet_equipment_max - $planet~planet_equipment)
		if ($planet~planet_equipment_max > 0) and (($planet~planet_equipment * 100) > ($planet~planet_equipment_max * 99))
			setvar $equtofill 0
		elseif ($equtofill < $player~total_holds)
			setvar $equtofill 0
		end
	end
else
	setvar $equtofill 0
end
return

#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
:checkfull
#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
setvar $farmretrystrip false
gosub :farmproductroom
if ($planet~emptyfigs > 0)
	setvar $figstofill ($planet~planet_fighters_max - $planet~planet_fighters)
	if ($planet~planet_fighters_max > 0) and (($planet~planet_fighters * 100) > ($planet~planet_fighters_max * 99))
		setvar $figstofill 0
	elseif ($figstofill < $ship~ship_fighters_max)
		setvar $figstofill 0
	end
	if ($figstofill = 0) and ($planet~dumpfigs > 0)
		setvar $planet~warpto $mysector
		gosub :ensurecitadelforpwarp
		gosub :planet~pwarp
		if ($planet~pwarpsuccess = false)
			setvar $switchboard~message "Unable to pwarp to sector "&$mysector&"*"
			gosub :switchboard~switchboard
			halt
		end
		send "s"
		waiton "<Scan Sector>"
		waiton "Fighters:"
		getword currentline $secfigs 2
		striptext $secfigs ","
		if ($secfigs >= (2000000000 - $ship~ship_fighters_max))
			setvar $switchboard~message "Sector is at max fighters, stopping.*"
			gosub :switchboard~switchboard
			halt
		end
		send "'" & $bot~bot_name & " movefig s*"
		waiton "{" & $bot~bot_name & "} - fighters moved"
		setvar $figstofill $planet~planet_fighters_max

		setvar $planet~warpto $farmsectorlist[$i]
		gosub :ensurecitadelforpwarp
		gosub :planet~pwarp
		if ($planet~pwarpsuccess = false)
			setvar $switchboard~message "Unable to pwarp to sector "&$farmsectorlist[$i]&"*"
			gosub :switchboard~switchboard
			halt
		end

		gosub :player~currentprompt
		if ($player~current_prompt = "Citadel")
			send "q"
			swaiton "Planet command"
		end
		setvar $farmretrystrip true
		return
	end
else
	setvar $figstofill 0
end
if ($planet~emptyfuelcolos > 0)
	setvar $fuelcolstofill ($planet~planet_fuel_colonists_max - $planet~planet_fuel_colonists)
	if ($planet~planet_fuel_colonists_max > 0) and (($planet~planet_fuel_colonists * 100) > ($planet~planet_fuel_colonists_max * 99))
		setvar $fuelcolstofill 0
	elseif ($fuelcolstofill < $player~total_holds)
		setvar $fuelcolstofill 0
	end
else
	setvar $fuelcolstofill 0
end
if ($planet~emptyorgcolos > 0)
	setvar $orgcolstofill ($planet~planet_organics_colonists_max - $planet~planet_organics_colonists)
	if ($planet~planet_organics_colonists_max > 0) and (($planet~planet_organics_colonists * 100) > ($planet~planet_organics_colonists_max * 99))
		setvar $orgcolstofill 0
	elseif ($orgcolstofill < $player~total_holds)
		setvar $orgcolstofill 0
	end
else
	setvar $orgcolstofill 0
end
if ($planet~emptyequcolos > 0)
	setvar $equcolstofill ($planet~planet_equipment_colonists_max - $planet~planet_equipment_colonists)
	if ($planet~planet_equipment_colonists_max > 0) and (($planet~planet_equipment_colonists * 100) > ($planet~planet_equipment_colonists_max * 99))
		setvar $equcolstofill 0
	elseif ($equcolstofill < $player~total_holds)
		setvar $equcolstofill 0
	end
else
	setvar $equcolstofill 0
end
if ($oretofill <= 0) and ($orgtofill <= 0) and ($equtofill <= 0) and ($fuelcolstofill <= 0) and ($orgcolstofill <= 0) and ($equcolstofill <= 0)
	if ($figstofill <= 0)
		setvar $farmplanetdone true
		return
	end
end
return

#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
:ensurecitadelforpwarp
#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
gosub :player~quikstats
if ($player~current_prompt = "Computer")
	send "q"
	gosub :player~quikstats
end
if ($player~current_prompt = "Command")
	setvar $planet~nocit true
	gosub :planet~landingsub
	gosub :player~quikstats
end
if ($player~current_prompt = "Planet")
	send "c "
	setstrigger farm_citadel_ready :farm_citadel_ready "Citadel command (?=help)"
	setstrigger farm_citadel_misroute :farm_citadel_misroute "Computer command [TL="
	pause

	:farm_citadel_ready
	killalltriggers
	gosub :player~quikstats
	return

	:farm_citadel_misroute
	killalltriggers
	send "q"
	gosub :player~quikstats
	if ($player~current_prompt = "Command")
		setvar $planet~nocit true
		gosub :planet~landingsub
		gosub :player~quikstats
	end
	if ($player~current_prompt = "Planet")
		send "c "
		swaiton "Citadel command (?=help)"
		gosub :player~quikstats
	end
end
setvar $planet~pwarp_scan false
return

#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
:discod
#-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-
setvar $tagline "[Farmer]"
setvar $taglineb "[Farmer]"
killalltriggers
echo "**"&ansi_14&$taglineb&ansi_15&" Disconnected **"

:disco_test
if (connected <> true)
	setdelaytrigger emancipate_cpu :emancipate_cpu 3000
	echo "**"&ansi_14&$taglineb&ansi_15&" Auto Land & Resume Initiated - Awaiting Connection!**"
	pause

	:emancipate_cpu
	goto :disco_test
end
waitfor "(?="
setdelaytrigger waitingabit :waitingabit 3000
echo "**"&ansi_14&$taglineb&ansi_15&" Connected - Waiting For Command Prompt!**"
pause

:waitingabit
killalltriggers
gosub :player~quikstats
if ($player~current_prompt = "Command")
	send " L Z"&#8&$planet~planet&"*  *  J  C  *  "
	setslinetrigger notlanded :notlanded "Are you sure you want to jettison all cargo?"
	settextlinetrigger landed :landed "<Enter Citadel>"
	setdelaytrigger testconn :testconn 3000
	pause

	:testconn
	killalltriggers
	if (connected = false)
		goto :disco_test
	else
		setvar $switchboard~message ""&$taglineb&" Problem Detected Unable to Land!*"
		gosub :switchboard~switchboard
		halt
	end

	:notlanded
	killalltriggers
	setvar $switchboard~message "Boton Unable To Land, Check my TA.*"
	gosub :switchboard~switchboard
	setvar $switchboard~message $taglineb&" - Unable To Land After Reconnect,Check My TA!**"
	gosub :switchboard~switchboard
	halt

	:landed
	killalltriggers
	setvar $switchboard~message $taglineb&" - Restarting!**"
	gosub :switchboard~switchboard
	waitfor "Message sent on sub-space channel"
	goto :farmplanet
elseif ($player~current_prompt = "Citadel")
	setvar $switchboard~message $taglineb&" - Restarting!**"
	gosub :switchboard~switchboard
	waitfor "Message sent on sub-space channel"
	goto :farmplanet
else
	send " p d 0* 0* 0* * *** * c q q q q q z 2 2 c q * z * *** * * '"&$taglineb&"Attempting to Reach Correct Prompt...*"
	settextlinetrigger emq_complete :emq_delay "Attempting to Reach Correct Prompt..."
	setdelaytrigger emq_delay :emq_delay 3000
	pause

	:emq_delay
	killalltriggers
	goto :disco_test
end

:setconnectiontriggers
killtrigger discod1
killtrigger discod2
seteventtrigger discod1 :discod "CONNECTION LOST"
seteventtrigger discod2 :discod "Connections have been temporarily disabled."
return

include "source\include\loadvars"
include "source\include\help"
include "source\include\ship"
include "source\include\player"
include "source\include\planet"
include "source\include\sector"
include "source\include\switchboard.ts"

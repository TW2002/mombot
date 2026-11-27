gosub :loadvars~loadvars
gosub :help~initialize
setvar $help~help[1]  $help~tab&"Upgrades planets using products and colonists in sector."
setvar $help~help[2]  $help~tab&"Products and Colos must on a port or planet in sector"
setvar $help~help[3]  $help~tab&" "
setvar $help~help[4]  $help~tab&"   Usage:   "
setvar $help~help[5]  $help~tab&" "
setvar $help~help[6]  $help~tab&"   >upgrade   "
setvar $help~help[7]  $help~tab&"   >upgrade 4 6 10"
setvar $help~help[8]  $help~tab&"   >upgrade ignore 3 7 11"
setvar $help~help[9]  $help~tab&" "
setvar $help~help[10]  $help~tab&"   Upgrades all planets in sector by default. "
setvar $help~help[11]  $help~tab&"   {planets} will only upgrade the specified planets"
setvar $help~help[12]  $help~tab&"   {ignore [planets]} will skip the specified planets"
setvar $help~help[13]  $help~tab&"   {reclaim:[planet]} borrows colonists from that planet and returns them."
gosub :help~helpfile

gosub :player~quikstats
setvar $startingprompt $player~current_prompt
if ($startingprompt = "Citadel")
	send "q"
	gosub :planet~getplanetinfo
	setvar $startingplanet $planet~planet
	send "q"
elseif ($startingprompt = "Planet")
	gosub :planet~getplanetinfo
	setvar $startingplanet $planet~planet
	send "q"
elseif ($startingprompt <> "Command")
	setvar $switchboard~message "Upgrade must be run from Command, Planet, or Citadel prompt.*"
	gosub :switchboard~switchboard
	halt
end

setvar $upgrade~commandline $bot~user_command_line
if ($upgrade~commandline = "")
	setvar $upgrade~commandline $user_command_line
end
lowercase $upgrade~commandline
getwordpos " "&$upgrade~commandline&" " $pos " ignore "
if ($pos > 0)
	setvar $ignore 1
else
	setvar $ignore 0
end

setvar $planetloop~ignorelist ""
setvar $planetloop~onlylist ""
setarray $planetloop~ignore 50
setarray $planetloop~only 50
setarray $upgrade~cacheplanet 2000
setarray $upgrade~cachesector 2000
setarray $upgrade~cacheamount 2000 3
setarray $upgrade~cachecolo 2000 3
setvar $upgrade~cachecount 0
loadvar $planet~planet_file
fileexists $upgrade~planetfileexists $planet~planet_file
if ($upgrade~planetfileexists)
	readtoarray $planet~planet_file $upgrade~planettypes
end

setvar $index 0
setvar $upgrade~reclaim_planet 0
while ($index < 50)
	add $index 1
	getword $upgrade~commandline $tmp $index "%%%"
	if ($tmp = "%%%")
		goto :end_ignoreloop
	end
	getwordpos $tmp $pos "reclaim:"
	if ($pos = 1)
		cuttext $tmp $upgrade~reclaim_planet 9 999
		isnumber $isnumber $upgrade~reclaim_planet
		if ($isnumber <> true) or ($upgrade~reclaim_planet <= 0)
			setvar $switchboard~message "Invalid registry for reclaim: option.*"
			gosub :switchboard~switchboard
			halt
		end
	end
	if ($tmp <> "ignore")
		if ($tmp <> "upgrade")
			isnumber $isnumber $tmp
			if ($isnumber = true)
				if ($tmp > 1)
					if ($ignore = 1)
						setvar $planetloop~ignorelist $planetloop~ignorelist&" "&$tmp
					else
						setvar $planetloop~onlylist $planetloop~onlylist&" "&$tmp
					end
				end
			end
		end
	end
end
:end_ignoreloop
#loadvar $MASSUPGRADESAVED

send "@"
waiton "Average Interval Lag:"

setvar $gameprefs~bank "MassUpgrade"
setvar $gameprefs~animation[$gameprefs~bank] "OFF"
#setvar $gameprefs~abortdisplayall[$gameprefs~bank] "OFF"
setvar $gameprefs~screenpauses[$gameprefs~bank] "OFF"
gosub :gameprefs~setgameprefs

if ($sector = 0)
	send "d"
	settextlinetrigger getsector :getsector "Sector  : "
	pause

	:getsector
	getword currentline $sector 3
	swaiton "Command [TL="
end

if (sector.planetcount[$sector] = 0)
	return
end

gosub :upgrade_clearshipholds
gosub :player~quikstats
setvar $holds $player~total_holds

setvar $planetloop~loopsub ":CHECKPLANET"
setvar $planetupgrade~failed 0

logging off
gosub :sector~voidadjacent
gosub :planetloop
gosub :player~currentprompt
if ($player~current_prompt = "Citadel")
	send "q"
	swaiton "Planet command"
	setvar $player~current_prompt "Planet"
end
if ($player~current_prompt = "Planet")
	send "q"
	swaiton "Command [TL="
	setvar $player~current_prompt "Command"
end
#setvar $gameprefs~abortdisplayall[$gameprefs~bank] "SPACE"
#gosub :gameprefs~setgameprefs
gosub :sector~clearvoidadjacent

logging on

if ($upgrade~reclaim_failed = true)
	setvar $switchboard~message "Could not reclaim upgrade colonists from planet #"&$planetupgrade~planetid&" to carrier #"&$upgrade~reclaim_planet&".*"
	gosub :switchboard~switchboard
end
if ($planetupgrade~failed = 0)
	setvar $switchboard~message "Successfully upgraded all planets in sector " $sector ".*"
	gosub :switchboard~switchboard
else
	setvar $switchboard~message "Unable to upgrade all planets in sector " $sector ".*"
	gosub :switchboard~switchboard
end
halt

:checkplanet
if ($upgrade~reclaim_planet > 0)
	if ($planetloop~id = $upgrade~reclaim_planet)
		return
	end
	setarray $upgrade~loan 3 3
	setarray $upgrade~loan_baseline 3
	setvar $upgrade~loan_baseline_known false
	setvar $upgrade~loan_amount 0
end
setvar $planetupgrade~planetid $planetloop~id
setvar $planetupgrade~sector $sector
setvar $planetupgrade~seek $seek
gosub :planetupgrade
if ($upgrade~loan_amount > 0)
	gosub :upgrade_reclaim_colonists
	if ($upgrade~reclaim_failed = true)
		setvar $planetupgrade~failed 1
		setvar $planetloop~found 1
	end
end
return

:planetloop
setvar $planetloop~i 1
setvar $planetloop~ignorecount 0

:planetloop_i
getword $planetloop~ignorelist $planetloop~ignore[$planetloop~i] $planetloop~i
if ($planetloop~ignore[$planetloop~i] <> 0)
	add $planetloop~i 1
	add $planetloop~ignorecount 1
	goto :planetloop_i
end
setvar $planetloop~ignorelist ""
setvar $planetloop~i 1
setvar $planetloop~onlycount 0

:planetloop_only_i
getword $planetloop~onlylist $planetloop~only[$planetloop~i] $planetloop~i
if ($planetloop~only[$planetloop~i] <> 0)
	add $planetloop~i 1
	add $planetloop~onlycount 1
	goto :planetloop_only_i
end
setvar $planetloop~onlylist ""

setvar $planetloop~found 0
send "l"

settextlinetrigger noplanet :planetloop_noplanet "There isn't a planet in this sector."
settextlinetrigger multipleplanets :planetloop_multipleplanets "Registry# and Planet Name"
settextlinetrigger singleplanet :planetloop_singleplanet "Landing sequence engaged..."
pause

:planetloop_noplanet
killtrigger multipleplanets
killtrigger singleplanet
return

:planetloop_multipleplanets
killtrigger singleplanet
killtrigger noplanet
setvar $upgrade~registry_menu true
setvar $planetloop~lastid 0

:planetloop_nextplanet
setstrigger planetschecked :planetloop_planetschecked "Land on which planet <Q to abort>"
settextlinetrigger getid :planetloop_getid "<"
pause

:planetloop_getid
getword currentline $planetloop~word 1
if ($planetloop~word = "Owned")
	settextlinetrigger getid :planetloop_getid "<"
	pause
end

killtrigger planetschecked
setvar $planetloop~line currentline
striptext $planetloop~line "<"
striptext $planetloop~line ">"
getword $planetloop~line $planetloop~id 1
if ($planetloop~id = "Land")
	goto :planetloop_planetschecked
end

gosub :planetloop_sub_checkignore

if (($planetloop~id > $planetloop~lastid) and ($planetloop~ignore = 0))
	send $planetloop~id "*"
	setvar $planetloop~lastid $planetloop~id
	gosub :planetloop_sub_check

	if ($planetloop~found <> 0)
		return
	end

	send "ql"
	waitfor "Registry# and Planet Name"
end
goto :planetloop_nextplanet

:planetloop_planetschecked
killtrigger getid
send "q*"
return

:planetloop_singleplanet
killtrigger multipleplanets
killtrigger noplanet
setvar $upgrade~registry_menu false
gosub :planetloop_sub_check
if ($planetloop~found = 0)
	send "q"
end
return

:planetloop_sub_check
settextlinetrigger check_getplanet :planetloop_check_getplanet "Planet #"
setstrigger check_planetprompt :planetloop_displayplanet "Planet command (?=help)"
pause

:planetloop_displayplanet
killtrigger check_getplanet
send "*"
settextlinetrigger check_getplanet :planetloop_check_getplanet "Planet #"
pause

:planetloop_check_getplanet
killtrigger check_planetprompt
getword currentline $planetloop~check_planet 2
striptext $planetloop~check_planet "#"

setvar $planetloop~id $planetloop~check_planet
gosub :planetloop_sub_checkignore

if ($planetloop~ignore = 0)
	gosub $planetloop~loopsub
end

return

:planetloop_sub_checkignore
setvar $planetloop~j 1
setvar $planetloop~ignore 0
if ($planetloop~onlycount > 0)
	setvar $planetloop~ignore 1
	:planetloop_only_j
	if ($planetloop~j <= $planetloop~onlycount)
		if ($planetloop~only[$planetloop~j] = $planetloop~id)
			setvar $planetloop~ignore 0
		else
			add $planetloop~j 1
			goto :planetloop_only_j
		end
	end
	return
end

:planetloop_j
if ($planetloop~j <= $planetloop~ignorecount)
	if ($planetloop~ignore[$planetloop~j] = $planetloop~id)
		setvar $planetloop~ignore 1
	else
		add $planetloop~j 1
		goto :planetloop_j
	end
end

return

:planetupgrade
setvar $planet~noheader 1
gosub :planet~planetinfo
if ($upgrade~reclaim_planet > 0) and ($upgrade~loan_baseline_known <> true)
	setvar $upgrade~loan_baseline[1] $planet~colo[1]
	setvar $upgrade~loan_baseline[2] $planet~colo[2]
	setvar $upgrade~loan_baseline[3] $planet~colo[3]
	setvar $upgrade~loan_baseline_known true
end
setvar $upgrade~cacheplanetid $planetupgrade~planetid
setvar $upgrade~cachesectorid $planetupgrade~sector
gosub :upgrade_cacheplanet
setvar $planetupgrade~level $planet~citadel
# Use the existing planet settings and display; no extra scans during transfers.
setarray $upgrade~colonistroom 3
setvar $upgrade~colonistcapacityknown false
setvar $upgrade~planetclass $planet~code&", "&$planet~planet_class_name
setvar $upgrade~classindex 0
while ($upgrade~classindex < $upgrade~planettypes)
	add $upgrade~classindex 1
	getwordpos $upgrade~planettypes[$upgrade~classindex] $upgrade~classpos $upgrade~planetclass
	if ($upgrade~classpos > 0)
		cuttext $upgrade~planettypes[$upgrade~classindex] $upgrade~classmatch $upgrade~classpos 999
		if ($upgrade~classmatch = $upgrade~planetclass)
			getword $upgrade~planettypes[$upgrade~classindex] $upgrade~colonistroom[1] 1
			getword $upgrade~planettypes[$upgrade~classindex] $upgrade~colonistroom[2] 3
			getword $upgrade~planettypes[$upgrade~classindex] $upgrade~colonistroom[3] 5
			setvar $upgrade~colonistcapacityknown true
			setvar $upgrade~totalcolonistcapacity 0
			setvar $upgrade~category 0
			while ($upgrade~category < 3)
				add $upgrade~category 1
				isnumber $upgrade~capacitynumber $upgrade~colonistroom[$upgrade~category]
				if ($upgrade~capacitynumber <> true)
					setvar $upgrade~colonistcapacityknown false
					setvar $upgrade~colonistroom[$upgrade~category] 0
				elseif ($upgrade~colonistroom[$upgrade~category] < 0)
					setvar $upgrade~colonistcapacityknown false
					setvar $upgrade~colonistroom[$upgrade~category] 0
				end
				add $upgrade~totalcolonistcapacity $upgrade~colonistroom[$upgrade~category]
				subtract $upgrade~colonistroom[$upgrade~category] $planet~colo[$upgrade~category]
				if ($upgrade~colonistroom[$upgrade~category] < 0)
					setvar $upgrade~colonistroom[$upgrade~category] 0
				end
			end
			if ($upgrade~totalcolonistcapacity <= 0)
				setvar $upgrade~colonistcapacityknown false
			end
			setvar $upgrade~classindex $upgrade~planettypes
		end
	end
end

setvar $best 0
setvar $bestscore 500000

if ($planet~planet_fuel_rate <> "N/A")
	if (($planet~planet_fuel_colonists / $planet~planet_fuel_rate) <= ($planet~planet_fuel_prod + 1))
		if ($planet~planet_fuel_rate < $bestscore)
			setvar $best 1
			setvar $bestscore $planet~planet_fuel_rate
		end
	end
end

if ($planet~planet_organics_rate <> "N/A")
	if (($planet~planet_organics_colonists / $planet~planet_organics_rate) <= ($planet~planet_organics_prod + 1))
		if ($planet~planet_organics_rate < $bestscore)
			setvar $best 2
			setvar $bestscore $planet~planet_organics_rate
		end
	end
end

if ($planet~planet_equipment_rate <> "N/A")
	if (($planet~planet_equipment_colonists / $planet~planet_equipment_rate) <= ($planet~planet_equipment_prod + 1))
		if ($planet~planet_equipment_rate < $bestscore)
			setvar $best 3
			setvar $bestscore $planet~planet_equipment_rate
		end
	end
end

if ($best = 0)
	setvar $dropcategory 1
else
	setvar $dropcategory $best
end

setvar $planetupgrade~destcategory $dropcategory

if (($planet~under_construction = true) or (($planet~buildtime > 0) or ($planetupgrade~level = 6)))
	return
end

if ($planetupgrade~level = 0)
	send "cy"
else
	send "cuyq"
end

settextlinetrigger cantupgrade :planetupgrade_cantupgrade "This Citadel cannot be upgraded further."
settextlinetrigger canupgrade :planetupgrade_canupgrade "the following:"
pause

:planetupgrade_cantupgrade
killtrigger canupgrade
return

:planetupgrade_canupgrade
killtrigger cantupgrade
settextlinetrigger getcolos :planetupgrade_getcolos "Colonists to support the construction,"
settextlinetrigger getfuel :planetupgrade_getfuel "units of Fuel Ore,"
settextlinetrigger getorg :planetupgrade_getorg "units of Organics,"
settextlinetrigger getequip :planetupgrade_getequip "units of Equipment and"
settextlinetrigger getdays :planetupgrade_getdays "days to construct."
pause

:planetupgrade_getcolos
getword currentline $planetupgrade~colosneeded 1
pause

:planetupgrade_getfuel
getword currentline $planetupgrade~fuelneeded 1
pause

:planetupgrade_getorg
getword currentline $planetupgrade~orgneeded 1
pause

:planetupgrade_getequip
getword currentline $planetupgrade~equipneeded 1
pause

:planetupgrade_getdays
getword currentline $planetupgrade~daysneeded 1
striptext $planetupgrade~colosneeded ","
striptext $planetupgrade~fuelneeded ","
striptext $planetupgrade~orgneeded ","
striptext $planetupgrade~equipneeded ","
divide $planetupgrade~colosneeded 1000

setvar $planetupgrade~totalcolos ($planet~colo[1] + ($planet~colo[2] + $planet~colo[3]))
subtract $planetupgrade~colosneeded $planetupgrade~totalcolos
subtract $planetupgrade~fuelneeded $planet~amount[1]
subtract $planetupgrade~orgneeded $planet~amount[2]
subtract $planetupgrade~equipneeded $planet~amount[3]

setvar $planetupgrade~capacityfailed 0
setvar $planetupgrade~capacityproduct ""

if (($planetupgrade~fuelneeded > 0) and (($planet~amount[1] + $planetupgrade~fuelneeded) > $planet~max[1]))
	setvar $planetupgrade~capacityfailed 1
	setvar $planetupgrade~capacityproduct "fuel ore"
end

if (($planetupgrade~orgneeded > 0) and (($planet~amount[2] + $planetupgrade~orgneeded) > $planet~max[2]))
	setvar $planetupgrade~capacityfailed 1
	setvar $planetupgrade~capacityproduct "organics"
end

if (($planetupgrade~equipneeded > 0) and (($planet~amount[3] + $planetupgrade~equipneeded) > $planet~max[3]))
	setvar $planetupgrade~capacityfailed 1
	setvar $planetupgrade~capacityproduct "equipment"
end

if ($planetupgrade~capacityfailed)
	setvar $planetupgrade~failed 1
	setvar $switchboard~message "Planet "&$planetupgrade~planetid&" cannot store the required "&$planetupgrade~capacityproduct&" for upgrade; skipping.*"
	gosub :switchboard~switchboard
	return
end

if (($planetupgrade~colosneeded <= 0) and (($planetupgrade~fuelneeded <= 0) and (($planetupgrade~orgneeded <= 0) and ($planetupgrade~equipneeded <= 0))))
	if ($planetupgrade~daysneeded = 0)
		setdelaytrigger upgradepause :planetupgrade_upgradepause 1000
		pause

		:planetupgrade_upgradepause
		send "d"
		goto :planetupgrade
	end

	return
end

send "q"

if ($planetupgrade~fuelneeded > 0)
	setvar $gather~sector $planetupgrade~sector
	setvar $gather~product 1
	setvar $gather~stayonplanet 0
	setvar $gather~ignorelist $planetupgrade~planetid
	setvar $gather~planetid $planetupgrade~planetid
	setvar $gather~quantity $planetupgrade~fuelneeded
	setvar $gather~seek $planetupgrade~seek
	gosub :gather

	if ($gather~failed)
		setvar $planetupgrade~failed 1
		setvar $planetloop~found 1
		setvar $switchboard~message "Unable to gather enough fuel ore to continue upgrading; stopping.*"
		gosub :switchboard~switchboard
		return
	end
end

if ($planetupgrade~orgneeded > 0)
	setvar $gather~sector $planetupgrade~sector
	setvar $gather~product 2
	setvar $gather~stayonplanet 0
	setvar $gather~ignorelist $planetupgrade~planetid
	setvar $gather~planetid $planetupgrade~planetid
	setvar $gather~quantity $planetupgrade~orgneeded
	setvar $gather~seek $planetupgrade~seek
	gosub :gather

	if ($gather~failed)
		setvar $planetupgrade~failed 1
		setvar $planetloop~found 1
		setvar $switchboard~message "Unable to gather enough organics to continue upgrading; stopping.*"
		gosub :switchboard~switchboard
		return
	end
end

if ($planetupgrade~equipneeded > 0)
	setvar $gather~sector $planetupgrade~sector
	setvar $gather~product 3
	setvar $gather~stayonplanet 0
	setvar $gather~ignorelist $planetupgrade~planetid
	setvar $gather~planetid $planetupgrade~planetid
	setvar $gather~quantity $planetupgrade~equipneeded
	setvar $gather~seek $planetupgrade~seek
	gosub :gather

	if ($gather~failed)
		setvar $planetupgrade~failed 1
		setvar $planetloop~found 1
		setvar $switchboard~message "Unable to gather enough equipment to continue upgrading; stopping.*"
		gosub :switchboard~switchboard
		return
	end
end

if ($planetupgrade~colosneeded > 0)
	setvar $gather~sector $planetupgrade~sector
	setvar $gather~product "C"
	setvar $gather~stayonplanet 0
	setvar $gather~ignorelist $planetupgrade~planetid
	setvar $gather~quantity $planetupgrade~colosneeded
	setvar $gather~planetid $planetupgrade~planetid
	setvar $gather~destcategory $planetupgrade~destcategory
	setvar $gather~seek $planetupgrade~seek
	gosub :gather

	if ($gather~destinationfull)
		setvar $planetupgrade~failed 1
		setvar $switchboard~message "Planet "&$planetupgrade~planetid&" has insufficient colonist room across all three categories; skipping.*"
		gosub :switchboard~switchboard
		return
	end

	if ($gather~failed)
		setvar $planetupgrade~failed 1
		setvar $planetloop~found 1
		setvar $switchboard~message "Unable to gather enough colonists to continue upgrading; stopping.*"
		gosub :switchboard~switchboard
		return
	end
end

send "l " $planetupgrade~planetid "*"
goto :planetupgrade

:upgrade_clearshipholds
gosub :player~currentprompt

if ($player~current_prompt = "Citadel")
	send "q"
	swaiton "Planet command (?=help)"
	setvar $player~current_prompt "Planet"
end

if ($player~current_prompt = "Planet")
	send "t n l 1* t n l 2* t n l 3*"
	swaiton "Planet command (?=help)"
elseif ($player~current_prompt = "Command")
	send "jy"
	swaiton "Command [TL="
end
return

:gather
setvar $gather~gathered 0
setvar $gather~failed 0
setvar $gather~destinationfull false

gosub :player~quikstats
if (($player~empty_holds <= 0) and (($player~ore_holds + ($player~organic_holds + $player~equipment_holds)) > 0))
	gosub :upgrade_clearshipholds
	gosub :player~quikstats
end

setvar $gather~holds $player~empty_holds

if ($gather~holds <= 0)
	setvar $gather~failed 1
	setvar $switchboard~message "Unable to clear ship holds while gathering product; skipping planet.*"
	gosub :switchboard~switchboard
	return
end

:gather_gogather
gosub :player~quikstats
if (($player~empty_holds <= 0) and (($player~ore_holds + ($player~organic_holds + $player~equipment_holds)) > 0))
	gosub :upgrade_clearshipholds
	gosub :player~quikstats
end

setvar $gather~holds $player~empty_holds

if ($gather~holds <= 0)
	setvar $gather~failed 1
	setvar $switchboard~message "Unable to clear ship holds while gathering product; skipping planet.*"
	gosub :switchboard~switchboard
	return
end

if (($gather~quantity - $gather~gathered) < $gather~holds)
	setvar $gather~get ($gather~quantity - $gather~gathered)
else
	setvar $gather~get $gather~holds
end

if ($gather~product = "C") and ($upgrade~reclaim_planet > 0)
	gosub :upgrade_find_loan_colonists
	if ($gather~failed)
		return
	end
elseif ($gather~seek)
	setvar $move~checksub ":GATHER_CHECKSECTOR"
	send "d"
	gosub :move~move
else
	gosub :upgrade_findcachedproduct

	if ($upgrade~cachefound <> 0)
		setvar $findproduct~location $upgrade~cachefound
		setvar $findproduct~category $upgrade~cachecategory
	else
		setvar $findproduct~quantity $gather~get
		setvar $findproduct~product $gather~product
		setvar $findproduct~ignorelist $gather~ignorelist
		setvar $findproduct~stayonplanet 1
		setvar $findproduct~sector $gather~sector

		gosub :findproduct~findproduct

		setvar $gather~ignorelist $findproduct~ignorelist

		if (($findproduct~location <> 0) and ($findproduct~location <> "P"))
			setvar $upgrade~cacheplanetid $findproduct~location
			setvar $upgrade~cachesectorid $gather~sector
			gosub :upgrade_cacheplanet
		end
	end

	if ($findproduct~location = 0)
		setvar $gather~failed 1
		return
	end

	setvar $gather~sourcesector $gather~sector
	setvar $gather~found $findproduct~location
end

if ($gather~product = "C")
	setvar $sourcecategory $findproduct~category
	setvar $destcategory $gather~destcategory
end

setvar $source $gather~found
setvar $sourcesector $gather~sourcesector
setvar $dest $gather~planetid
setvar $destsector $gather~sector
setvar $product $gather~product
setvar $quantity ($gather~quantity - $gather~gathered)
setvar $safe 0
gosub :moveproduct
gosub :upgrade_applycachedmove
if ($product = "C") and ($upgrade~reclaim_planet > 0) and ($source = $upgrade~reclaim_planet)
	setvar $upgrade~loan_category 0
	while ($upgrade~loan_category < 3)
		add $upgrade~loan_category 1
		add $upgrade~loan[$upgrade~loan_category][$sourcecategory] $upgrade~colonistsdelivered[$upgrade~loan_category]
	end
	add $upgrade~loan_amount $moved
end

if ($gather~destinationfull)
	return
end

add $gather~gathered $moved

if ($gather~gathered < $gather~quantity)
	send "q"
	swaiton "Command [TL="
	goto :gather_gogather
end

if ($gather~stayonplanet = 0)
	send "q"
	swaiton "Command [TL="
end
return

:upgrade_find_loan_colonists
setvar $upgrade~loan_land $upgrade~reclaim_planet
gosub :upgrade_land_for_loan
if ($planet~successfulplanet <> true)
	setvar $gather~failed 1
	return
end
gosub :planet~getplanetinfo
setvar $upgrade~cacheplanetid $upgrade~reclaim_planet
setvar $upgrade~cachesectorid $gather~sector
gosub :upgrade_cacheplanet
setvar $findproduct~category 1
while ($findproduct~category < 3) and ($planet~colo[$findproduct~category] <= 0)
	add $findproduct~category 1
end
if ($planet~colo[$findproduct~category] <= 0)
	send "q"
	swaiton "Command [TL="
	setvar $gather~failed 1
	return
end
setvar $gather~found $upgrade~reclaim_planet
setvar $gather~sourcesector $gather~sector
return

:upgrade_reclaim_colonists
gosub :player~quikstats
if ($player~current_sector <> $planetupgrade~sector) or ($player~empty_holds <> $player~total_holds)
	goto :upgrade_reclaim_failed
end
if ($player~current_prompt = "Citadel")
	send "q"
	swaiton "Planet command (?=help)"
elseif ($player~current_prompt = "Command")
	setvar $upgrade~loan_land $planetupgrade~planetid
	gosub :upgrade_land_for_loan
	if ($planet~successfulplanet <> true)
		goto :upgrade_reclaim_failed
	end
elseif ($player~current_prompt <> "Planet")
	goto :upgrade_reclaim_failed
end
gosub :planet~getplanetinfo
if ($planet~planet <> $planetupgrade~planetid)
	goto :upgrade_reclaim_failed
end
setvar $upgrade~cacheplanetid $planetupgrade~planetid
setvar $upgrade~cachesectorid $planetupgrade~sector
gosub :upgrade_cacheplanet

# Never take a category below the population observed before this upgrade.
setvar $upgrade~return_category 0
while ($upgrade~return_category < 3)
	add $upgrade~return_category 1
	setvar $upgrade~lent ($upgrade~loan[$upgrade~return_category][1] + ($upgrade~loan[$upgrade~return_category][2] + $upgrade~loan[$upgrade~return_category][3]))
	if ($upgrade~lent > 0) and (($planet~colo[$upgrade~return_category] - $upgrade~loan_baseline[$upgrade~return_category]) < $upgrade~lent)
		goto :upgrade_reclaim_failed
	end
end
setvar $upgrade~return_category 0
setvar $upgrade~return_at_target true
while ($upgrade~return_category < 3)
	add $upgrade~return_category 1
	setvar $upgrade~return_to 0
	while ($upgrade~return_to < 3)
		add $upgrade~return_to 1
		setvar $upgrade~return_qty $upgrade~loan[$upgrade~return_category][$upgrade~return_to]
		if ($upgrade~return_qty > 0)
			if ($upgrade~return_at_target <> true)
				setvar $upgrade~loan_land $planetupgrade~planetid
				gosub :upgrade_land_for_loan
				if ($planet~successfulplanet <> true)
					goto :upgrade_reclaim_failed
				end
			end
			setvar $source $planetupgrade~planetid
			setvar $dest $upgrade~reclaim_planet
			setvar $sourcesector $planetupgrade~sector
			setvar $destsector $planetupgrade~sector
			setvar $product "C"
			setvar $quantity $upgrade~return_qty
			setvar $sourcecategory $upgrade~return_category
			setvar $destcategory $upgrade~return_to
			setvar $upgrade~colonistcapacityknown false
			setvar $safe 0
			gosub :moveproduct
			gosub :upgrade_applycachedmove
			if ($moved <> $upgrade~return_qty)
				goto :upgrade_reclaim_failed
			end
			send "q"
			swaiton "Command [TL="
			setvar $upgrade~return_at_target false
		end
	end
end
setvar $upgrade~loan_land $planetupgrade~planetid
gosub :upgrade_land_for_loan
if ($planet~successfulplanet <> true)
	goto :upgrade_reclaim_failed
end
return

:upgrade_reclaim_failed
setvar $upgrade~reclaim_failed true
return

:upgrade_land_for_loan
setvar $planet~planet $upgrade~loan_land
setvar $planet~nocit true
setvar $planet~notakefigs true
setvar $planet~fastlanding true
setvar $planet~land_and_lift false
gosub :planet~landingsub
setvar $planet~fastlanding false
return

:gather_checksector
setvar $findproduct~quantity $gather~get
setvar $findproduct~product $gather~product
setvar $findproduct~ignorelist $gather~ignorelist
setvar $findproduct~stayonplanet 1
setvar $findproduct~sector $move~cursector

gosub :findproduct~findproduct

setvar $gather~ignorelist $findproduct~ignorelist

if ($findproduct~location <> 0)
	setvar $move~found 1
	setvar $gather~sourcesector $move~cursector
	setvar $gather~found $findproduct~location
	if ($findproduct~location <> "P")
		setvar $upgrade~cacheplanetid $findproduct~location
		setvar $upgrade~cachesectorid $move~cursector
		gosub :upgrade_cacheplanet
	end
end

return

:upgrade_cacheplanet
if ($planet~planet <= 0)
	setvar $planet~planet $upgrade~cacheplanetid
end
if ($planet~planet <= 0)
	return
end
if ($planet~current_sector <= 0)
	setvar $planet~current_sector $upgrade~cachesectorid
end
if ($planet~current_sector <= 0)
	setvar $planet~current_sector $player~current_sector
end
setvar $upgrade~cacheindex 0
setvar $upgrade~i 1
while ($upgrade~i <= $upgrade~cachecount)
	if ($upgrade~cacheplanet[$upgrade~i] = $planet~planet)
		setvar $upgrade~cacheindex $upgrade~i
		setvar $upgrade~i 2001
	else
		add $upgrade~i 1
	end
end
if ($upgrade~cacheindex = 0)
	add $upgrade~cachecount 1
	setvar $upgrade~cacheindex $upgrade~cachecount
	setvar $upgrade~cacheplanet[$upgrade~cacheindex] $planet~planet
end
setvar $upgrade~cachesector[$upgrade~cacheindex] $planet~current_sector
setvar $upgrade~cacheamount[$upgrade~cacheindex][1] $planet~amount[1]
setvar $upgrade~cacheamount[$upgrade~cacheindex][2] $planet~amount[2]
setvar $upgrade~cacheamount[$upgrade~cacheindex][3] $planet~amount[3]
setvar $upgrade~cachecolo[$upgrade~cacheindex][1] $planet~colo[1]
setvar $upgrade~cachecolo[$upgrade~cacheindex][2] $planet~colo[2]
setvar $upgrade~cachecolo[$upgrade~cacheindex][3] $planet~colo[3]
return

:upgrade_cacheignored
setvar $upgrade~cacheignore 0
setvar $upgrade~j 1
while ($upgrade~j <= 50)
	getword $gather~ignorelist $upgrade~ignoreplanet $upgrade~j
	if ($upgrade~ignoreplanet = 0)
		setvar $upgrade~j 51
	else
		if ($upgrade~ignoreplanet = $upgrade~cacheplanet[$upgrade~i])
			setvar $upgrade~cacheignore 1
			setvar $upgrade~j 51
		else
			add $upgrade~j 1
		end
	end
end
return

:upgrade_findcachedproduct
setvar $upgrade~cachefound 0
setvar $upgrade~cachecategory 0
setvar $upgrade~i 1
while ($upgrade~i <= $upgrade~cachecount)
	if ($upgrade~cachesector[$upgrade~i] = $gather~sector)
		gosub :upgrade_cacheignored
		if ($upgrade~cacheignore = 0)
			if ($gather~product = "C")
				setvar $upgrade~j 1
				while ($upgrade~j <= 3)
					if ($upgrade~cachecolo[$upgrade~i][$upgrade~j] >= $gather~get)
						setvar $upgrade~cachefound $upgrade~cacheplanet[$upgrade~i]
						setvar $upgrade~cachecategory $upgrade~j
						setvar $upgrade~i 2001
						setvar $upgrade~j 4
					else
						add $upgrade~j 1
					end
				end
			else
				if ($upgrade~cacheamount[$upgrade~i][$gather~product] >= $gather~get)
					setvar $upgrade~cachefound $upgrade~cacheplanet[$upgrade~i]
					setvar $upgrade~i 2001
				end
			end
		end
	end
	add $upgrade~i 1
end
if ($upgrade~cachefound <> 0)
	send "l " $upgrade~cachefound "*"
	swaiton "Planet command (?=help)"
end
return

:upgrade_getcacheindex
setvar $upgrade~cacheindex 0
setvar $upgrade~i 1
while ($upgrade~i <= $upgrade~cachecount)
	if ($upgrade~cacheplanet[$upgrade~i] = $upgrade~queryplanet)
		setvar $upgrade~cacheindex $upgrade~i
		setvar $upgrade~i 2001
	else
		add $upgrade~i 1
	end
end
return

:upgrade_getsourceamount
setvar $upgrade~cachehit 0
setvar $upgrade~sourceamount 0
setvar $upgrade~queryplanet $source
gosub :upgrade_getcacheindex
if ($upgrade~cacheindex > 0)
	setvar $upgrade~cachehit 1
	if ($product = "C")
		setvar $upgrade~sourceamount $upgrade~cachecolo[$upgrade~cacheindex][$sourcecategory]
	else
		setvar $upgrade~sourceamount $upgrade~cacheamount[$upgrade~cacheindex][$product]
	end
end
return

:upgrade_applycachedmove
if ($moved <= 0)
	return
end
if ($source <> "P")
	setvar $upgrade~queryplanet $source
	gosub :upgrade_getcacheindex
	if ($upgrade~cacheindex > 0)
		if ($product = "C")
			subtract $upgrade~cachecolo[$upgrade~cacheindex][$sourcecategory] $moved
			if ($upgrade~cachecolo[$upgrade~cacheindex][$sourcecategory] < 0)
				setvar $upgrade~cachecolo[$upgrade~cacheindex][$sourcecategory] 0
			end
		else
			subtract $upgrade~cacheamount[$upgrade~cacheindex][$product] $moved
			if ($upgrade~cacheamount[$upgrade~cacheindex][$product] < 0)
				setvar $upgrade~cacheamount[$upgrade~cacheindex][$product] 0
			end
		end
	end
end
if ($dest <> "P")
	setvar $upgrade~queryplanet $dest
	gosub :upgrade_getcacheindex
	if ($upgrade~cacheindex = 0)
		add $upgrade~cachecount 1
		setvar $upgrade~cacheindex $upgrade~cachecount
		setvar $upgrade~cacheplanet[$upgrade~cacheindex] $dest
		setvar $upgrade~cachesector[$upgrade~cacheindex] $destsector
	end
	if ($product = "C")
		setvar $upgrade~j 0
		while ($upgrade~j < 3)
			add $upgrade~j 1
			add $upgrade~cachecolo[$upgrade~cacheindex][$upgrade~j] $upgrade~colonistsdelivered[$upgrade~j]
		end
	else
		add $upgrade~cacheamount[$upgrade~cacheindex][$product] $moved
	end
end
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

:moveproduct
gosub :player~quikstats

if ($player~planet_scanner = "Yes")
	setvar $pscan 1
else
	setvar $pscan 0
end
# Trust the live landing menu for the upgrade sector, not its cached planet count.
setvar $upgrade~source_registry (sector.planetcount[$sourcesector] > 1)
setvar $upgrade~dest_registry (sector.planetcount[$destsector] > 1)
if ($sourcesector = $planetupgrade~sector)
	setvar $upgrade~source_registry $upgrade~registry_menu
end
if ($destsector = $planetupgrade~sector)
	setvar $upgrade~dest_registry $upgrade~registry_menu
end
setvar $upgrade~source_land "l "
setvar $upgrade~dest_land "l "
if ($pscan or $upgrade~source_registry)
	setvar $upgrade~source_land "l "&$source&"*"
end
if ($pscan or $upgrade~dest_registry)
	setvar $upgrade~dest_land "l "&$dest&"*"
end
setvar $credits $player~credits
setvar $moved 0
setvar $restore_haggle 0

if (($source = "P") and haggle)
	setvar $restore_haggle 1
	autohaggle off
end

if ($product = 4)
	send "qc;ql " $source "* "
	settextlinetrigger getmaxfigs :getmaxfigs "Max Fighters:"
	pause

	:getmaxfigs
	cuttext currentline $product_holds 48 7
	striptext $product_holds ","
	striptext $product_holds " "
else
	setvar $product_holds $player~total_holds
end

if ($sourcesector <> $destsector)
	setvar $safe 1
end

if ($product = "C")
	setarray $upgrade~colonistsdelivered 3
	setvar $pickuptext "snt"&$sourcecategory
	setvar $dropofftext "snl"&$destcategory
	setvar $waittext "The Colonists disembark to begin their new life."
elseif ($product = 4)
	setvar $pickuptext "mnt"
	setvar $dropofftext "mnl"
	setvar $waittext "There are currently "
else
	setvar $pickuptext "tnt"&$product
	setvar $dropofftext "tnl"&$product
	setvar $waittext "Which product are you leaving?"
end

if (($source = "P") and ($portquantity = 0))
	send "cr*q"
	waiton "Commerce report for "

	if ($product = 1)
		settextlinetrigger getproduct :getproduct "Fuel Ore   "
	elseif ($product = 2)
		settextlinetrigger getproduct :getproduct "Organics   "
	else
		settextlinetrigger getproduct :getproduct "Equipment  "
	end
	pause

	:getproduct
	if ($product = 1)
		getword currentline $portquantity 4
	else
		getword currentline $portquantity 3
	end
end

if ($source = "P")
	if ($portquantity < $quantity)
		setvar $quantity $portquantity
	end
else
	gosub :upgrade_getsourceamount
	if ($upgrade~cachehit)
		if ($product = "C")
			setvar $planet~colo[$sourcecategory] $upgrade~sourceamount
		else
			setvar $planet~amount[$product] $upgrade~sourceamount
		end
		if ($upgrade~sourceamount < $quantity)
			setvar $quantity $upgrade~sourceamount
		end
	else
		send "d"
		setvar $planet~noheader 1
		gosub :planet~planetinfo
		setvar $upgrade~cacheplanetid $source
		setvar $upgrade~cachesectorid $sourcesector
		gosub :upgrade_cacheplanet

		if ($product = "C")
			if ($planet~colo[$sourcecategory] < $quantity)
				setvar $quantity $planet~colo[$sourcecategory]
			end
		else
			if ($planet~amount[$product] < $quantity)
				setvar $quantity $planet~amount[$product]
			end
		end
	end
end

if ($product = "C") and ($upgrade~colonistcapacityknown = true)
	setvar $upgrade~roomtotal ($upgrade~colonistroom[1] + $upgrade~colonistroom[2] + $upgrade~colonistroom[3])
	if ($quantity > $upgrade~roomtotal)
		setvar $quantity $upgrade~roomtotal
		setvar $gather~destinationfull true
	end
	if ($quantity <= 0)
		send "q"
		if ($sourcesector <> $destsector)
			setvar $warpdest $destsector
			gosub :warpto
		end
	gosub :sub_landdest
		waiton "Planet #"&$dest&" in sector "
		swaiton "Planet command (?=help)"
		gosub :restorehaggle
		return
	end
end

if ($safe)
	setvar $firstrun 1
	setvar $finished 0

	if ($product = "C")
		setvar $planetamount $planet~colo[$sourcecategory]
	else
		setvar $planetamount $planet~amount[$product]
	end

	:safecycle
	if ($quantity < $product_holds)
		setvar $pickup $quantity
	else
		setvar $pickup $product_holds
	end
	if ($product = "C") and ($upgrade~colonistcapacityknown = true)
		while ($upgrade~colonistroom[$destcategory] = 0)
			add $destcategory 1
			if ($destcategory > 3)
				setvar $destcategory 1
			end
		end
		if ($pickup > $upgrade~colonistroom[$destcategory])
			setvar $pickup $upgrade~colonistroom[$destcategory]
		end
		setvar $dropofftext "snl"&$destcategory
	end

	if ($source = "P")
		if ($pickup = 0)
			gosub :sub_landdest
			waiton "Planet #"&$dest
			swaiton "Planet command (?=help)"
			gosub :restorehaggle
			return
		end

		if ($product = 1)
			setvar $buyprod "Fuel"
		elseif ($product = 2)
			setvar $buyprod "Organics"
		else
			setvar $buyprod "Equipment"
		end

		:retryhaggle
		send "pt"
		setvar $trade_sector $sourcesector

		if ($pickup < $product_holds)
			setvar $quantity $pickup
		end

		waiton "Docking..."
		settextlinetrigger buy :buy "We are selling up to "
		settextlinetrigger sell :sell "We are buying up to "
		pause

		:buy
		killtrigger getcredits
		killtrigger done
		settexttrigger onhand :buyonhand "]?"
		pause

		:sell
		goto :buy

		:buyonhand
		getword currentline $product 5
		if ($product <> $buyprod)
			send "0*"
			settexttrigger getcredits :getcredits "empty cargo holds."
			pause
		end
		send "*"

		settexttrigger getcredits :getcredits "empty cargo holds."
		pause

		:getcredits
		killtrigger class0
		killtrigger buy
		killtrigger sell
		getword currentline $credits 3
		striptext $credits ","
		settextlinetrigger buy :buy "We are selling up to "
		settextlinetrigger sell :sell "We are buying up to "
		setstrigger haggledone :haggledone "Command [TL="
		pause

		:haggledone
		killtrigger buy
		killtrigger sell

		if ($abort)
			goto :retryhaggle
		end

		if ($credits < 10000)
			setvar $finished 1
		end
	else
		if ($firstrun = 0)
			setvar $planet~noheader 1
			gosub :planet~planetinfo

			if ($product = "C")
				setvar $planetamount $planet~colo[$sourcecategory]
			else
				setvar $planetamount $planet~amount[$product]
			end
		end

		if ($planetamount < $pickup)
			setvar $pickup $planetamount
		end

		if ($pickup = 0)
			setvar $finished 1
			send "q"
		else
			if ($pickup = $product_holds)
				send $pickuptext "*q"
			else
				send $pickuptext $pickup "*q"
			end
		end
	end

	if ($sourcesector <> $destsector)
		setvar $warpdest $destsector
		gosub :warpto
	end

	if ($finished)
		gosub :sub_landdest
		waiton "<Preparing ship to land"
	else
		send $upgrade~dest_land $dropofftext "*"
		waiton $waittext
	end

	swaiton "Planet command (?=help)"
	subtract $quantity $pickup
	add $moved $pickup
	if ($product = "C")
		add $upgrade~colonistsdelivered[$destcategory] $pickup
		subtract $upgrade~colonistroom[$destcategory] $pickup
		setvar $gather~destcategory $destcategory
	end

	if (($quantity <= 0) or $finished)
		gosub :restorehaggle
		return
	end

	send "q"

	if ($sourcesector <> $destsector)
		setvar $warpdest $sourcesector
		gosub :warpto
	end

	if ($source <> "P")
		gosub :sub_landsource
	end

	setvar $firstrun 0
	goto :safecycle
else
	setvar $cycles ($quantity / $product_holds)
	setvar $remainder ($quantity - ($cycles * $product_holds))

	if ($remainder > 0)
		add $cycles 1
	end

	if ($source <> "P")
		send "q"
	end

	if ($cycles <= 0)
		gosub :sub_landdest
		gosub :restorehaggle
		return
	end

	setvar $gameprefs~bank "MOVEPRODUCT"
	setvar $gameprefs~ansi[$gameprefs~bank] "ON"
	gosub :gameprefs~setgameprefs

	setvar $clock 3
	setvar $upgrade~pendingunloads 0

	:cycle
	setvar $send ""
	setvar $upgrade~loadsize $product_holds
	if ($cycles = 1) and ($remainder > 0)
		setvar $upgrade~loadsize $remainder
	end

	if ($source = "P")
		setvar $send "pt"

		if ((($product = 2) or ($product = 3)) and (port.buyfuel[$sourcesector] = 0))
			setvar $send $send&"0*"
		end
		if (($product = 3) and (port.buyorg[$sourcesector] = 0))
			setvar $send $send&"0*"
		end

		if (($cycles = 1) and ($remainder > 0))
			setvar $send $send&$remainder&"**"
		else
			setvar $send $send&"**"
		end

		if ((($product = 1) or ($product = 2)) and (port.buyequip[$sourcesector] = 0))
			setvar $send $send&"0*"
		end
		if (($product = 1) and (port.buyorg[$sourcesector] = 0))
			setvar $send $send&"0*"
		end
	else
		setvar $send $send&$upgrade~source_land

		if (($cycles = 1) and ($remainder > 0))
			setvar $send $send&$pickuptext&$remainder&"*q"
		else
			setvar $send $send&$pickuptext&"*q"
		end
	end

	if ($product = "C") and ($upgrade~colonistcapacityknown = true)
		# Split unloads inside the same burst; keep the same number of ship trips.
		setvar $send $send&$upgrade~dest_land
		setvar $upgrade~unloadleft $upgrade~loadsize
		while ($upgrade~unloadleft > 0)
			while ($upgrade~colonistroom[$destcategory] = 0)
				add $destcategory 1
				if ($destcategory > 3)
					setvar $destcategory 1
				end
			end
			setvar $upgrade~unload $upgrade~unloadleft
			if ($upgrade~unload > $upgrade~colonistroom[$destcategory])
				setvar $upgrade~unload $upgrade~colonistroom[$destcategory]
			end
			setvar $send $send&"snl"&$destcategory&$upgrade~unload&"*"
			subtract $upgrade~colonistroom[$destcategory] $upgrade~unload
			subtract $upgrade~unloadleft $upgrade~unload
			add $upgrade~colonistsdelivered[$destcategory] $upgrade~unload
			add $upgrade~pendingunloads 1
		end
		setvar $send $send&"q"
		setvar $gather~destcategory $destcategory
	else
		# Missing settings retain the original batched unload behavior.
		setvar $send $send&$upgrade~dest_land&$dropofftext&"*q"
		add $upgrade~pendingunloads 1
		if ($product = "C")
			add $upgrade~colonistsdelivered[$destcategory] $upgrade~loadsize
		end
	end

	send $send
	subtract $cycles 1

	add $moved $upgrade~loadsize

	if ($cycles <= 0)
		while ($upgrade~pendingunloads > 0)
			waiton $waittext
			subtract $upgrade~pendingunloads 1
		end

		setvar $gameprefs~bank "MOVEPRODUCT"
		gosub :gameprefs~setgameprefs

		gosub :sub_landdest
		waiton "Planet #"&$dest&" in sector "
		swaiton "Planet command (?=help)"
		gosub :restorehaggle
		return
	end

	if ($clock > 0)
		subtract $clock 1
	else
		if ($source = "P")
			settextlinetrigger getcredits :cyclegetcredits "Your offer ["
			pause

			:cyclegetcredits
			getword currentline $offer 3
			striptext $offer ","
			striptext $offer "["
			striptext $offer "]"
			subtract $credits $offer

			if ($credits < 10000)
				setvar $cycles 0
			end
		end
		waiton $waittext
		subtract $upgrade~pendingunloads 1
	end

	goto :cycle
end

:warpto
if ((sectors > 5000) or ($warpdest < 600))
	send $warpdest "*"
else
	send $warpdest
end

settextlinetrigger moveproduct_warp_arrived :warp_arrived "You are already in that sector!"
settextlinetrigger moveproduct_warp_begin :warp_begin "<Move>"
pause

:warp_begin
killtrigger moveproduct_warp_arrived
setstrigger moveproduct_warp_start :warp_start "Engage the Autopilot?"
settexttrigger moveproduct_warp_twarp :warp_twarp "Do you want to engage"
settextlinetrigger moveproduct_warp_single :warp_single "Sector  :"
pause

:warp_twarp
send "n"

:warp_start
send "e"

:warp_single
killtrigger moveproduct_warp_start
killtrigger moveproduct_warp_twarp
killtrigger moveproduct_warp_single
killtrigger moveproduct_warp_abort

setvar $warp_stopprompt 1
setvar $warp_mineprompt 1

:warp_mid
killtrigger moveproduct_warp_tollfigs
killtrigger moveproduct_warp_figs
killtrigger moveproduct_warp_stopprompt
killtrigger moveproduct_warp_mines
killtrigger moveproduct_warp_nextsector
killtrigger moveproduct_warp_done

settextlinetrigger moveproduct_warp_nextsector :warp_nextsector "Sector  :"
settextlinetrigger moveproduct_warp_tollfigs :warp_tollfigs "You have to destroy the fighters or pay"
settextlinetrigger moveproduct_warp_figs :warp_figs "You have to destroy the fighters to remain"
settexttrigger moveproduct_warp_stopprompt :warp_stopprompt "Stop in this sector"
settexttrigger moveproduct_warp_mines :warp_minesprompt "Mined Sector:"
setstrigger moveproduct_warp_done :warp_arrived "Command [TL="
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
killtrigger moveproduct_warp_arrived
killtrigger moveproduct_warp_nextsector
killtrigger moveproduct_warp_tollfigs
killtrigger moveproduct_warp_figs
killtrigger moveproduct_warp_stopprompt
killtrigger moveproduct_warp_mines
killtrigger moveproduct_warp_begin
killtrigger moveproduct_warp_done
return

:restorehaggle
if ($restore_haggle = 1)
	autohaggle on
	setvar $restore_haggle 0
end
return

:sub_landdest
send $upgrade~dest_land
return

:sub_landsource
send $upgrade~source_land
return

# includes:
include "source\include\gameprefs"
include "source\include\findproduct"
include "source\include\haggle"
include "source\include\sector"
include "source\include\loadvars"
include "source\include\move"
include "source\include\help"
include "source\include\switchboard.ts"

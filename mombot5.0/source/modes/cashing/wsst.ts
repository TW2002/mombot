







gosub :~loadvars~loadvars
setarray $wsstsafety~alienfigs SECTORS
gosub :~wsstsafety~arm
loadvar $game~genesis_cost
loadvar $game~atomic_cost
loadvar $game~max_planets_per_sector
loadvar $game~steal_factor
loadvar $bot~bot_name
loadvar $bot~subspace
loadvar $bot~safe_ship

setvar $bot~command "wsst"

gosub :~help~initialize
setvar $help~help[1] $help~tab&"World Sell-Steal-Transport "
setvar $help~help[2] $help~tab&" - wsst [ship2] {cash dropoff} {f} {s} {safe|passive} {furbpoint} "
setvar $help~help[3] $help~tab&"   Options: "
setvar $help~help[4] $help~tab&"     {cash dropoff} - if started from planet citadel  "
setvar $help~help[5] $help~tab&"     {f}            - buy fighters"
setvar $help~help[6] $help~tab&"     {s}            - buy shields "
setvar $help~help[7] $help~tab&"     {safe}         - Will not mow to locations, scans and moves"
setvar $help~help[8] $help~tab&"     {passive}      - Will be safe, as well as avoid any enemy fighters "
setvar $help~help[9] $help~tab&"     {furbpoint}    - Terra, Dock (default), Alpha, Rylos "
setvar $help~help[10] $help~tab&"     {limp}         - Will lay 3 limps/sector if Furbing at Dock. "
setvar $help~help[11] $help~tab&"     {armid}        - Will lay 3 armids/sector if Furbing at Dock. "
setvar $help~help[12] $help~tab&"     {quiet}        - Will not braodcast BUSTED msg's on SubSpace  "
setvar $help~help[13] $help~tab&"     {x100}         - Will Drop 100 Fighters per sector "
gosub :~help~helpfile

setvar $player~save TRUE
setvar $CASH_TO_HOLD_ONTO 500000

gosub :~player~quikstats

setvar $DROPLIMPS " "&$bot~user_command_line&" "
lowercase $DROPLIMPS
getwordpos $DROPLIMPS $POS " limp "
if ($POS = 0)
  setvar $DROPLIMPS FALSE
else
  setvar $DROPLIMPS TRUE
end

setvar $DROPARMIDS " "&$bot~user_command_line&" "
lowercase $DROPARMIDS
getwordpos $DROPARMIDS $POS " armid "
if ($POS = 0)
  setvar $DROPARMIDS FALSE
else
  setvar $DROPARMIDS TRUE
end

setvar $QUIET " "&$bot~user_command_line&" "
lowercase $QUIET
getwordpos $QUIET $POS " quiet "
if ($POS = 0)
  setvar $QUIET FALSE
else
  setvar $QUIET TRUE
end

setvar $X100 " "&$bot~user_command_line&" "
lowercase $X100
getwordpos $X100 $POS " x100 "
if ($POS = 0)
  setvar $X100 FALSE
else
  setvar $X100 TRUE
end

setvar $X1000 " "&$bot~user_command_line&" "
lowercase $X1000
getwordpos $X1000 $POS " x1000 "
if ($POS = 0)
  setvar $X1000 FALSE
else
  setvar $X1000 TRUE
  setvar $X100 FALSE
end

setvar $STARTINGLOCATION $player~current_prompt
isnumber $ISPARAMONENUMBER $bot~parm1
isnumber $ISPARAMTWONUMBER $bot~parm2
isnumber $ISPARAMTHREENUMBER $bot~parm3

if (($STARTINGLOCATION <> "Citadel") and ($STARTINGLOCATION <> "Command"))
  setvar $switchboard~message "World SST must be run from command or citadel prompt*"
  gosub :~switchboard~switchboard
  halt
end
gosub :~ship~getshipstats

lowercase $bot~parm1
if ($ISPARAMONENUMBER = TRUE)
  setvar $WSST_SHIP2 $bot~parm1
  if ($ISPARAMTWONUMBER = TRUE)
    setvar $DROPCASHLIMIT $bot~parm2
  end
else
  setvar $switchboard~message "Please use wsst [ship2#] format.*"
  gosub :~switchboard~switchboard
  halt
end
if ($player~experience < 500)
  setvar $switchboard~message "You do not have enough experience to run WorldSST.*"
  gosub :~switchboard~switchboard
  halt
end
if ($player~credits < 200000)
  setvar $switchboard~message "You must have at least 200,000 credits on hand to run WorldSST.*"
  gosub :~switchboard~switchboard
  halt
end
cuttext $player~alignment $NEG_CK 1 1

striptext $player~alignment "-"
if (($player~alignment < 100) and ($NEG_CK = "-"))
  setvar $switchboard~message "Need -100 Alignment Minimum to run World SST.*"
  gosub :~switchboard~switchboard
  halt
end
if ($NEG_CK <> "-")
  setvar $switchboard~message "Need -100 Alignment Minimum to run World SST.*"
  gosub :~switchboard~switchboard
  halt
end
getwordpos " "&$bot~user_command_line&" " $POS " f "
if ($POS > 0)
  setvar $REFURBFIGHTERS TRUE
else
  setvar $REFURBFIGHTERS FALSE
end
getwordpos " "&$bot~user_command_line&" " $POS " s "
if ($POS > 0)
  setvar $REFURBSHIELDS TRUE
else
  setvar $REFURBSHIELDS FALSE
end
setvar $SAFEFIGHTERLEVEL 5000
getwordpos " "&$bot~user_command_line&" " $POS " safe "
if ($POS > 0)
  setvar $ULTRASAFE TRUE
  setvar $SAFEFIGHTERLEVEL 100
else
  setvar $ULTRASAFE FALSE
end

getwordpos " "&$bot~user_command_line&" " $POS " passive "
if ($POS > 0)
  setvar $PASSIVE TRUE
  setvar $SAFEFIGHTERLEVEL 0
else
  setvar $PASSIVE FALSE
end
setvar $wsstsafety~allowoffensive (($ULTRASAFE = FALSE) and ($PASSIVE = FALSE))

setvar $FURBING $map~stardock

setvar $TEMP "  "&$bot~user_command_line&"  "
getwordpos $TEMP $POS " alpha "
if (($POS <> 0) and ($map~alpha_centauri <> 0))
  setvar $FURBING $map~alpha_centauri
end
getwordpos $TEMP $POS " rylos "
if (($POS <> 0) and ($map~rylos <> 0))
  setvar $FURBING $map~rylos
end
getwordpos $TEMP $POS " dock "
if (($POS <> 0) and ($map~stardock <> 0))
  setvar $FURBING $map~stardock
end

getwordpos $TEMP $POS " terra "
if (($POS <> 0) and ($map~stardock <> 0))
  setvar $FURBING 1
end

setvar $PORTAVERAGE 1
setvar $CASHDEPOSITED 0
gosub :~player~quikstats
setvar $STARTCASH $player~credits
setvar $WSST_SHIP1 $player~ship_number
setvar $STARTINGLOCATION $player~current_prompt
if ($STARTINGLOCATION = "Citadel")
  send "q"
  gosub :~planet~getplanetinfo
  send "q* "
  waitfor "Command [TL="
  send "j y * "
  waitfor "Command [TL="
  setvar $CASHDROPPLANET $planet~planet
  setvar $CASHDROPSECTOR $player~current_sector
else
  send "j y * "
  waitfor "Command [TL="
  setvar $CASHDROPPLANET 0
  setvar $CASHDROPSECTOR 0
end
if ($DROPCASHLIMIT <= 0)
  setvar $DROPCASHLIMIT 10000000
end
if (($CASHDROPSECTOR = 0) or ($CASHDROPPLANET = 0))
  setvar $DROPCASHATBASE FALSE
else
  setvar $DROPCASHATBASE TRUE
end

if ($WSST_SHIP2 <= 0)
  setvar $switchboard~message "Invalid ship number entered for second ship.*"
  gosub :~switchboard~switchboard
  setvar $bot~mode "General"
  savevar $bot~mode
  halt
end

if ($game~steal_factor <= 0)
  setvar $switchboard~message "Missing steal factor setting, refresh mombot!*"
  setvar $bot~mode "General"
  savevar $bot~mode
  halt
end

setvar $ALARM_CHECK " "&$bot~user_command_line&" "
lowercase $ALARM_CHECK
getwordpos $ALARM_CHECK $POS " alarm "
if ($POS = 0)
  setvar $ALARM_ACTIVE FALSE
else
  setvar $ALARM_ACTIVE TRUE
  if ($bot~safe_ship <= 0)
    send "'You can't run alarm without safe ship variable set.*"
    halt
  end
  if (($bot~safe_ship = $WSST_SHIP1) or ($bot~safe_ship = $WSST_SHIP2))
    send "'You can't run alarm and use your safe ship to WSST.*"
    halt
  end
end

setvar $STARTINGSECTOR $player~current_sector
setvar $INSHIP1 TRUE
setvar $P1CHK 3
setvar $P2CHK 3

if ($map~rylos > 10)
  setvar $REFURBPORT $map~rylos
elseif ($map~alpha_centauri > 10)
  setvar $REFURBPORT $map~alpha_centauri
else
  setvar $REFURBPORT 1
end

gosub :CHECKSSTSHIPS

if ($FOUNDSHIP2 <> TRUE)
  setvar $switchboard~message "Ship #2 entered for Planet SST was not valid for this sector.*"
  gosub :~switchboard~switchboard
  halt
end

setvar $switchboard~message "World SST Powering Up!*"
gosub :~switchboard~switchboard

setvar $haggle~nativehagglemode FALSE
gosub :~haggle~configurenativehaggle

gosub :SETUPSHIP
setvar $TRANSPORTRANGE1 $STARTUPTRANSPORTRANGE
setvar $MAXHOLDS1 $STARTUPMAXHOLDS
gosub :TRANSPORT
gosub :SETUPSHIP
setvar $TRANSPORTRANGE2 $STARTUPTRANSPORTRANGE
setvar $MAXHOLDS2 $STARTUPMAXHOLDS
gosub :TRANSPORT
if ($TRANSPORTRANGE1 <= $TRANSPORTRANGE2)
  setvar $TRANSPORTRANGE $TRANSPORTRANGE1
else
  setvar $TRANSPORTRANGE $TRANSPORTRANGE2
end

setvar $switchboard~message "Minimum transport range of these two ships is "&$TRANSPORTRANGE&".*"
gosub :~switchboard~switchboard

setvar $SHIP1SECTOR $player~current_sector
setvar $SHIP2SECTOR $player~current_sector
setvar $SHIP1NEEDSPORT TRUE
setvar $SHIP2NEEDSPORT TRUE
setvar $I 1
setvar $YES TRUE
setvar $BUSTED FALSE
setarray $EQUIPATPORT SECTORS
setarray $FUELATPORT SECTORS
setarray $BUILDINGPORT SECTORS
setarray $wsst_unconfirmed_steals SECTORS

window "CASH" 300 170 "World SST - "&GAMENAME "ONTOP"
gosub :DISPLAYCREDITS
setvar $wsst_resume_ready TRUE
:WSST



if (($player~unlimitedgame = FALSE) and ($player~turns <= $bot~bot_turn_limit))
  goto :ENDSST
end
gosub :FINDSSTPORTS

# During recovery, resume at the other port if the current one was the last steal.
if ($wsst_resume_guard)
  if ((($INSHIP1) and ($SHIP1SECTOR = $wsst_resume_lra)) or (($INSHIP1 = FALSE) and ($SHIP2SECTOR = $wsst_resume_lra)))
    if ($INSHIP1)
      setvar $wsst_resume_expected $WSST_SHIP2
      setvar $wsst_resume_expected_sector $SHIP2SECTOR
    else
      setvar $wsst_resume_expected $WSST_SHIP1
      setvar $wsst_resume_expected_sector $SHIP1SECTOR
    end
    setvar $wsst_resuming TRUE
    gosub :~wsstsafety~arm
    gosub :TRANSPORT
    gosub :WSSTRESUMESTATS
    setvar $wsst_resuming FALSE
    killtrigger wsst_recovery_timeout
  end
end

setvar $BUSTED FALSE
while ($BUSTED = FALSE)
  if (($player~unlimitedgame = FALSE) and ($player~turns <= $bot~bot_turn_limit))
    goto :ENDSST
  end
  getsectorparameter $SHIP1SECTOR "BUSTED" $ISBUSTED1
  getsectorparameter $SHIP2SECTOR "BUSTED" $ISBUSTED2
  if ($ISBUSTED1 = TRUE)
    setvar $SHIP1NEEDSPORT TRUE
  end
  if ($ISBUSTED2 = TRUE)
    setvar $SHIP2NEEDSPORT TRUE
  end
  if (($ISBUSTED1 = TRUE) or ($ISBUSTED2 = TRUE))
    goto :WSST
  end
  gosub :STEAL
end

send "#"
gosub :~player~quikstats
loadvar $bot~alarm_list
if ($ALARM_ACTIVE and ($bot~alarm_list <> ""))
  loadvar $bot~who_is_online
  lowercase $bot~alarm_list
  lowercase $bot~who_is_online
  getwordpos $bot~alarm_list $POS ","
  if ($POS > 0)
    splittext $bot~alarm_list $ALARM ","
  else
    setarray $ALARM 1
    setvar $ALARM[1] $bot~alarm_list
    setvar $ALARM 1
  end
  setvar $I 1
  while ($I <= $ALARM)
    getwordpos $bot~who_is_online $POS " "&$ALARM[$I]&" "
    if ($POS > 0)
      send "'Alarm triggered by "&$ALARM[$I]&", contingency plan engaged.*"
      send "'"&$bot~bot_name&" x x*"
      halt
    end
    add $I 1
  end
end

setvar $SHIP1MINREFURB (($MAXHOLDS1 * 7) / 8)
setvar $SHIP2MINREFURB (($MAXHOLDS2 * 7) / 8)
if (($SHIP1TOTALHOLDS < $SHIP1MINREFURB) or ($SHIP2TOTALHOLDS < $SHIP2MINREFURB))
  gosub :REFURB
  gosub :~player~quikstats
  if (($player~ore_holds > 0) or ($player~organic_holds > 0))
    setvar $switchboard~message "Unable to clear cargo holds after refurb; stopping before steal.*"
    gosub :~switchboard~switchboard
    goto :ENDSST
  end
end

if (($DROPCASHATBASE = TRUE) and ($player~credits >= $DROPCASHLIMIT))
  gosub :DROPCASHATBASE
end

goto :WSST
:TRANSPORT

if ($TRANSPORTRANGE > 0)
  if ($INSHIP1)
    setvar $TRANSPORTTARGETSECTOR $SHIP2SECTOR
  else
    setvar $TRANSPORTTARGETSECTOR $SHIP1SECTOR
  end
  if ($TRANSPORTTARGETSECTOR > 0)
    getdistance $TRANSPORTDIST $player~current_sector $TRANSPORTTARGETSECTOR
    if (($TRANSPORTDIST < 0) or ($TRANSPORTDIST > $TRANSPORTRANGE))
      setvar $FINDSHIPFORTRANSPORT TRUE
      gosub :FINDSHIP
      if ($INSHIP1)
        setvar $TARGETSHIPHOPS $FOUND2HOPS
      else
        setvar $TARGETSHIPHOPS $FOUND1HOPS
      end
      if (($TARGETSHIPHOPS < 0) or ($TARGETSHIPHOPS > $TRANSPORTRANGE))
        setvar $switchboard~message "Other SST ship is not in transport range; stopping before xport.*"
        gosub :~switchboard~switchboard
        halt
      end
    end
  end
end

if ($INSHIP1)
  send "x        "&$WSST_SHIP2&"* q * "
  setvar $player~ship_number $WSST_SHIP2
else
  send "x        "&$WSST_SHIP1&"* q * "
  setvar $player~ship_number $WSST_SHIP1
end
savevar $player~ship_number
killtrigger 1
killtrigger 2
killtrigger 3
settextlinetrigger 1 :TRANSPORTED "Security code accepted"
settextlinetrigger 2 :NONEAVAILABLE "That is not an available ship."
settextlinetrigger 3 :OUTOFRANGE "only has a transport range of"
pause
:OUTOFRANGE
:NONEAVAILABLE

if ($wsst_resuming)
  goto :~wsstsafety~resumefailed
end
killtrigger 1
killtrigger 2
killtrigger 3
halt
:TRANSPORTED


killtrigger 1
killtrigger 2
killtrigger 3
if ($INSHIP1)
  setvar $INSHIP1 FALSE
else
  setvar $INSHIP1 TRUE
end
setvar $player~turns ($player~turns - 1)
savevar $player~turns
return
:SETUPSHIP



gosub :~wsstsafety~clear
send "j y * "
waitfor "Command [TL="
send "c;"
waiton "Transport Range:"
getword CURRENTLINE $STARTUPTRANSPORTRANGE 6
getword CURRENTLINE $STARTUPMAXHOLDS 3
send "q"
waitfor "Command [TL="
return
:CHECKSSTSHIPS



setvar $FOUNDSHIP2 FALSE
gosub :~wsstsafety~clear
send "wn*"
settextlinetrigger OTHER :SHIPLINE " "&$player~current_sector&" "
settextlinetrigger NOSHIPS :SHIPDONE_NO_PROMPT "You do not own any other ships in this sector!"
pause
:SHIPLINE

gosub :~wsstsafety~clear
add $SHIPCOUNT 1
getword CURRENTLINE $TEMPID 1
if ($TEMPID = $WSST_SHIP2)
  setvar $FOUNDSHIP2 TRUE
end
settextlinetrigger OTHER :SHIPLINE " "&$player~current_sector&" "
settextlinetrigger NOMORE :SHIPDONE "Choose which ship to tow "
pause
:SHIPDONE

gosub :~wsstsafety~clear
waitfor "Command [TL="
return
:SHIPDONE_NO_PROMPT

gosub :~wsstsafety~clear
return
:MOVEINTOSECTOR

setvar $RESULT ""
setvar $DROPFIGS TRUE
setvar $RESULT $RESULT&"m "&$MOVEINTOSECTOR&"*"
if (($MOVEINTOSECTOR > 10) and ($MOVEINTOSECTOR <> $map~stardock))
  if ($player~fighters > $ship~ship_max_attack)
    setvar $RESULT $RESULT&"za"&$ship~ship_max_attack&"* * "
  else
    setvar $RESULT $RESULT&"za"&$player~fighters&"* * "
  end
end
if (($DROPFIGS = TRUE) and (($MOVEINTOSECTOR > 10) and (($MOVEINTOSECTOR <> $map~stardock) and (($J > 2) or ($COURSEFROMDB and ($J > 1))))))
  setvar $FIG_DROP 1
  if ($X100)
    if ($player~fighters > 1000)
      setvar $FIG_DROP 100
      setvar $player~fighters ($player~fighters - 100)
    end
  elseif ($X1000)
    if ($player~fighters > 10000)
      setvar $FIG_DROP 1000
      setvar $player~fighters ($player~fighters - 1000)
    end
  end
  setvar $RESULT $RESULT&"f  z  "&$FIG_DROP&"* z  c  d  *  "
end
if ($DROPLIMPS)
  setvar $RESULT $RESULT&"  H  2  Z  3*  Z C  *  "
end
if ($DROPARMIDS)
  setvar $RESULT $RESULT&"  H  1  Z  3*  Z C  *  "
end
send $RESULT




gosub :~wsstsafety~scan
return
:FINDSSTPORTS


setarray $wsst_rejected_hops 16
setvar $wsst_rejected_count 0
while ($SHIP1NEEDSPORT = TRUE)
  if ($INSHIP1 <> TRUE)
    gosub :TRANSPORT
  end
  :TRYNEWROUTESHIP1
  gosub :~wsstsafety~scan
  setvar $DESTINATION 0
  while ($DESTINATION = 0)
    gosub :~player~quikstats
    gosub :GETRANDOMCOURSE
  end
  if ($COURSEFROMDB)
    setvar $J 2
  else
    setvar $J 3
  end
  while (($J <= $COURSELENGTH) and ($SHIP1NEEDSPORT = TRUE))
    setvar $MOVEINTOSECTOR $COURSE[$J]
    setvar $wsstsafety~planetsector $MOVEINTOSECTOR
    gosub :~wsstsafety~checkplanets
    if ($CONTAINSSHIELDEDPLANET)
      echo "*Avoiding shielded planet*"
      gosub :REJECTSSTHOP
      goto :TRYNEWROUTESHIP1
    end
    if ($wsstsafety~alienfigs[$MOVEINTOSECTOR] > $player~fighters)
      echo "*Avoiding stronger aliens in sector " $MOVEINTOSECTOR "*"
      gosub :REJECTSSTHOP
      goto :TRYNEWROUTESHIP1
    end
    setvar $FIGOWNER SECTOR.FIGS.OWNER[$MOVEINTOSECTOR]
    setvar $MINEOWNER SECTOR.MINES.OWNER[$MOVEINTOSECTOR]
    setvar $LIMPOWNER SECTOR.LIMPETS.OWNER[$MOVEINTOSECTOR]
    setvar $FIGCOUNT SECTOR.FIGS.QUANTITY[$MOVEINTOSECTOR]
    setvar $wsstsafety~fightersector $MOVEINTOSECTOR
    setvar $wsstsafety~fighterlimit $SAFEFIGHTERLEVEL
    gosub :~wsstsafety~sectorfighters
    if ($wsstsafety~fightersafe <> TRUE)
      echo "*Avoiding "&$wsstsafety~sectorfigs&" enemy fighters in sector "&$MOVEINTOSECTOR&".*"
      gosub :REJECTSSTHOP
      goto :TRYNEWROUTESHIP1
    end
    gosub :MOVEINTOSECTOR
    getsectorparameter $MOVEINTOSECTOR "BUSTED" $ISBUSTED
    setvar $TESTSECTOR $MOVEINTOSECTOR
    gosub :ISUSABLESSTPORTCANDIDATE
    if (($CANDIDATEPORTVALID = TRUE) and ($ISBUSTED <> TRUE))
      gosub :CHECKSSTPORTRANGE
    end
    if (($CANDIDATEPORTVALID = TRUE) and (($ISBUSTED <> TRUE) and ($MOVEINTOSECTOR <> $SHIP2SECTOR)))
      gosub :~player~quikstats
      setvar $SHIP1NEEDSPORT FALSE
      setvar $SHIP1SECTOR $COURSE[$J]
      setvar $TESTSECTOR $COURSE[$J]
      gosub :GETSSTPORTINFO
      if ($PORTINFOVALID)
        setvar $SHIP1TOTALHOLDS $player~total_holds
        setvar $SHIP1EQUIPMENT $player~equipment_holds
        gosub :DISPLAYCREDITS
      else
        setvar $SHIP1NEEDSPORT TRUE
        goto :TRYNEWROUTESHIP1
      end
    else
      setvar $K 1
      setvar $ISFOUND FALSE
      while ((SECTOR.WARPS[$COURSE[$J]][$K] > 0) and ($ISFOUND = FALSE))
        setvar $CHECKINGNEIGHBOR SECTOR.WARPS[$COURSE[$J]][$K]
        getsectorparameter $CHECKINGNEIGHBOR "BUSTED" $ISBUSTED
        setvar $wsstsafety~planetsector $CHECKINGNEIGHBOR
        gosub :~wsstsafety~checkplanets
        setvar $FIGOWNER SECTOR.FIGS.OWNER[$CHECKINGNEIGHBOR]
        setvar $MINEOWNER SECTOR.MINES.OWNER[$CHECKINGNEIGHBOR]
        setvar $LIMPOWNER SECTOR.LIMPETS.OWNER[$CHECKINGNEIGHBOR]
        setvar $FIGCOUNT SECTOR.FIGS.QUANTITY[$CHECKINGNEIGHBOR]
        setvar $TESTSECTOR $CHECKINGNEIGHBOR
        gosub :ISUSABLESSTPORTCANDIDATE
        if ($wsstsafety~alienfigs[$CHECKINGNEIGHBOR] > $player~fighters)
          setvar $CANDIDATEPORTVALID FALSE
        end
        if (($CANDIDATEPORTVALID = TRUE) and ($ISBUSTED <> TRUE))
          gosub :CHECKSSTPORTRANGE
        end
        if (($CANDIDATEPORTVALID = TRUE) and ((($ISBUSTED <> TRUE) and ((($CHECKINGNEIGHBOR <> $SHIP2SECTOR) and ((($CONTAINSSHIELDEDPLANET = FALSE) and ((($FIGCOUNT <= $SAFEFIGHTERLEVEL) and (($FIGOWNER = "belong to your Corp") or ($FIGOWNER = "yours")))))))))))
          setvar $MOVEINTOSECTOR $CHECKINGNEIGHBOR
          gosub :MOVEINTOSECTOR
          setvar $SHIP1NEEDSPORT FALSE
          setvar $SHIP1SECTOR $CHECKINGNEIGHBOR
          gosub :~player~quikstats
          setvar $TESTSECTOR $CHECKINGNEIGHBOR
          gosub :GETSSTPORTINFO
          if ($PORTINFOVALID)
            setvar $SHIP1TOTALHOLDS $player~total_holds
            setvar $SHIP1EQUIPMENT $player~equipment_holds
            gosub :DISPLAYCREDITS
            setvar $ISFOUND TRUE
          else
            setvar $SHIP1NEEDSPORT TRUE
            goto :TRYNEWROUTESHIP1
          end
        end
        add $K 1
      end
    end
    add $J 1
  end
end

if ($SHIP2NEEDSPORT = TRUE)
  setvar $wsst_rejected_count 0
  if ($INSHIP1)
    gosub :TRANSPORT
  end
  :TRYNEWROUTESHIP2
  gosub :~wsstsafety~scan
  setvar $DESTINATION 0
  while ($DESTINATION = 0)
    gosub :~player~quikstats
    gosub :GETRANDOMCOURSE
  end
  if ($COURSEFROMDB)
    setvar $J 2
  else
    setvar $J 3
  end
  while (($J <= $COURSELENGTH) and ($SHIP2NEEDSPORT = TRUE))
    setvar $MOVEINTOSECTOR $COURSE[$J]
    setvar $wsstsafety~planetsector $MOVEINTOSECTOR
    gosub :~wsstsafety~checkplanets
    if ($CONTAINSSHIELDEDPLANET)
      gosub :REJECTSSTHOP
      goto :TRYNEWROUTESHIP2
    end
    if ($wsstsafety~alienfigs[$MOVEINTOSECTOR] > $player~fighters)
      echo "*Avoiding stronger aliens in sector " $MOVEINTOSECTOR "*"
      gosub :REJECTSSTHOP
      goto :TRYNEWROUTESHIP2
    end
    setvar $FIGOWNER SECTOR.FIGS.OWNER[$MOVEINTOSECTOR]
    setvar $MINEOWNER SECTOR.MINES.OWNER[$MOVEINTOSECTOR]
    setvar $LIMPOWNER SECTOR.LIMPETS.OWNER[$MOVEINTOSECTOR]
    setvar $FIGCOUNT SECTOR.FIGS.QUANTITY[$MOVEINTOSECTOR]
    setvar $wsstsafety~fightersector $MOVEINTOSECTOR
    setvar $wsstsafety~fighterlimit $SAFEFIGHTERLEVEL
    gosub :~wsstsafety~sectorfighters
    if ($wsstsafety~fightersafe <> TRUE)
      echo "*Avoiding "&$wsstsafety~sectorfigs&" enemy fighters in sector "&$MOVEINTOSECTOR&".*"
      gosub :REJECTSSTHOP
      goto :TRYNEWROUTESHIP2
    end
    gosub :MOVEINTOSECTOR
    getsectorparameter $COURSE[$J] "BUSTED" $ISBUSTED
    setvar $TESTSECTOR $COURSE[$J]
    gosub :ISUSABLESSTPORTCANDIDATE
    if (($CANDIDATEPORTVALID = TRUE) and ($ISBUSTED <> TRUE))
      gosub :CHECKSSTPORTRANGE
    end
    if (($CANDIDATEPORTVALID = TRUE) and (($ISBUSTED <> TRUE) and ($COURSE[$J] <> $SHIP1SECTOR)))
      setvar $SHIP2NEEDSPORT FALSE
      setvar $SHIP2SECTOR $COURSE[$J]
      gosub :~player~quikstats
      setvar $TESTSECTOR $COURSE[$J]
      gosub :GETSSTPORTINFO
      if ($PORTINFOVALID)
        setvar $SHIP2TOTALHOLDS $player~total_holds
        setvar $SHIP2EQUIPMENT $player~equipment_holds
        gosub :DISPLAYCREDITS
      else
        setvar $SHIP2NEEDSPORT TRUE
        goto :TRYNEWROUTESHIP2
      end
    else
      setvar $K 1
      setvar $ISFOUND FALSE
      while ((SECTOR.WARPS[$COURSE[$J]][$K] > 0) and ($ISFOUND = FALSE))
        setvar $CHECKINGNEIGHBOR SECTOR.WARPS[$COURSE[$J]][$K]
        setvar $wsstsafety~planetsector $CHECKINGNEIGHBOR
        gosub :~wsstsafety~checkplanets
        setvar $FIGOWNER SECTOR.FIGS.OWNER[$CHECKINGNEIGHBOR]
        setvar $MINEOWNER SECTOR.MINES.OWNER[$CHECKINGNEIGHBOR]
        setvar $LIMPOWNER SECTOR.LIMPETS.OWNER[$CHECKINGNEIGHBOR]
        setvar $FIGCOUNT SECTOR.FIGS.QUANTITY[$CHECKINGNEIGHBOR]
        getsectorparameter $CHECKINGNEIGHBOR "BUSTED" $ISBUSTED
        setvar $TESTSECTOR $CHECKINGNEIGHBOR
        gosub :ISUSABLESSTPORTCANDIDATE
        if ($wsstsafety~alienfigs[$CHECKINGNEIGHBOR] > $player~fighters)
          setvar $CANDIDATEPORTVALID FALSE
        end
        if (($CANDIDATEPORTVALID = TRUE) and ($ISBUSTED <> TRUE))
          gosub :CHECKSSTPORTRANGE
        end
        if (($CANDIDATEPORTVALID = TRUE) and ((($ISBUSTED <> TRUE) and ((($CHECKINGNEIGHBOR <> $SHIP1SECTOR) and ((($CONTAINSSHIELDEDPLANET = FALSE) and ((($FIGCOUNT <= $SAFEFIGHTERLEVEL) and (($FIGOWNER = "belong to your Corp") or ($FIGOWNER = "yours")))))))))))
          setvar $MOVEINTOSECTOR $CHECKINGNEIGHBOR
          gosub :MOVEINTOSECTOR
          setvar $SHIP2NEEDSPORT FALSE
          setvar $SHIP2SECTOR $CHECKINGNEIGHBOR
          gosub :~player~quikstats
          setvar $TESTSECTOR $CHECKINGNEIGHBOR
          gosub :GETSSTPORTINFO
          if ($PORTINFOVALID)
            setvar $SHIP2TOTALHOLDS $player~total_holds
            setvar $SHIP2EQUIPMENT $player~equipment_holds
            gosub :DISPLAYCREDITS
            setvar $ISFOUND TRUE
          else
            setvar $SHIP2NEEDSPORT TRUE
            goto :TRYNEWROUTESHIP2
          end
        end
        add $K 1
      end
    end
    add $J 1
  end
  if ($SHIP2NEEDSPORT = TRUE)
    goto :TRYNEWROUTESHIP2
  end
else

  gosub :FINDSHIP

  if (($DIST1 < 0) or ($DIST2 < 0) or ($DIST1 > $TRANSPORTRANGE) or ($DIST2 > $TRANSPORTRANGE))
    if ($INSHIP1)
      setvar $SHIP1NEEDSPORT TRUE
    else
      setvar $SHIP2NEEDSPORT TRUE
    end
    gosub :GETCOURSE
    setvar $J 2
    setvar $RESULT ""
    while ($J <= ($COURSELENGTH - 1))
      setvar $RESULT $RESULT&" m "&$COURSE[$J]&"* "
      if (($COURSE[$J] > 10) and ($COURSE[$J] <> STARDOCK))
        setvar $RESULT $RESULT&" z a "&$ship~ship_max_attack&"* * "
      end
      if (($COURSE[$J] > 10) and (($COURSE[$J] <> STARDOCK) and ($J > 2)))
        setvar $RESULT $RESULT&" f 1 * c d "
        setsectorparameter $COURSE[$J] "FIGSEC" TRUE
      end

      add $J 1
    end
    send $RESULT&" ** "
    gosub :~player~quikstats
    goto :FINDSSTPORTS
  end
end
  return
  :REJECTSSTHOP

  if ($wsst_rejected_count >= 16)
    setvar $switchboard~message "No safe port-search route after avoiding 16 sectors; stopped in sector "&$player~current_sector&".*"
    gosub :~switchboard~switchboard
    halt
  end
  add $wsst_rejected_count 1
  setvar $wsst_rejected_hops[$wsst_rejected_count] $MOVEINTOSECTOR
  return

  :GETRANDOMCOURSE




  gosub :~wsstsafety~clear
  setarray $COURSE 80
  setvar $COURSELENGTH 0
  setvar $SECTORS ""
  setvar $COURSEFROMDB FALSE
  setvar $wsst_recovery_route false
  getrnd $DESTINATION 11 SECTORS
  if ($INSHIP1)
    setvar $OTHERSECTOR $SHIP2SECTOR
  else
    setvar $OTHERSECTOR $SHIP1SECTOR
  end
  if (($TRANSPORTRANGE > 0) and ($OTHERSECTOR > 0))
    # Recover toward the other ship after a cash-drop or refurb trip.
    setvar $RANGEFROM $player~current_sector
    setvar $RANGETO $OTHERSECTOR
    gosub :GETRANGEDISTANCE
    if (($RANGEDIST < 0) or ($RANGEDIST > $TRANSPORTRANGE))
      setvar $DESTINATION $OTHERSECTOR
      setvar $wsst_recovery_route true
    else
      setvar $RANGEFROM $OTHERSECTOR
      setvar $RANGETO $player~current_sector
      gosub :GETRANGEDISTANCE
      if (($RANGEDIST < 0) or ($RANGEDIST > $TRANSPORTRANGE))
        setvar $DESTINATION $OTHERSECTOR
        setvar $wsst_recovery_route true
      end
    end
  end
  if ($wsst_rejected_count > 0)
    gosub :PLOT_SST_DETOUR
    if ($COURSE <= 0)
      setvar $switchboard~message "No known safe port-search route from sector "&$player~current_sector&" around rejected hop "&$wsst_rejected_hops[$wsst_rejected_count]&".*"
      gosub :~switchboard~switchboard
      halt
    end
  else
    getcourse $COURSE $player~current_sector $DESTINATION
  end
  if ($COURSE > 0)
    setvar $COURSEFROMDB TRUE
    setvar $COURSELENGTH ($COURSE + 1)
    return
  end
  settextlinetrigger SECTORLINETRIG :SECTORSLINE " > "
  send "^f*"&$DESTINATION&"**q"
  pause
  :PLOT_SST_DETOUR

  # Apply only to this synchronous DB plot; never change the server's avoids.
  listavoids $wsst_original_avoids
  setarray $wsst_added_avoids 16
  setvar $wsst_block_index 1
  while ($wsst_block_index <= $wsst_rejected_count)
    setvar $wsst_block_sector $wsst_rejected_hops[$wsst_block_index]
    setvar $wsst_avoid_index 1
    while ($wsst_avoid_index <= $wsst_original_avoids)
      if ($wsst_original_avoids[$wsst_avoid_index] = $wsst_block_sector)
        goto :NEXT_SST_BLOCK
      end
      add $wsst_avoid_index 1
    end
    setavoid $wsst_block_sector
    setvar $wsst_added_avoids[$wsst_block_index] true
    :NEXT_SST_BLOCK
    add $wsst_block_index 1
  end
  getcourse $COURSE $player~current_sector $DESTINATION
  if ($wsst_recovery_route <> true)
    setvar $wsst_plot_tries 1
    while ($COURSE <= 0) and ($wsst_plot_tries < 12)
      getrnd $DESTINATION 11 SECTORS
      getcourse $COURSE $player~current_sector $DESTINATION
      add $wsst_plot_tries 1
    end
  end
  setvar $wsst_block_index 1
  while ($wsst_block_index <= $wsst_rejected_count)
    if ($wsst_added_avoids[$wsst_block_index] = true)
      clearavoid $wsst_rejected_hops[$wsst_block_index]
    end
    add $wsst_block_index 1
  end
  return

  :GETCOURSE


  gosub :~wsstsafety~clear
  setvar $COURSELENGTH 0
  setarray $COURSE 80
  setvar $SECTORS ""
  getcourse $COURSE CURRENTSECTOR $DESTINATION
  if ($COURSE > 0)
    setvar $COURSELENGTH ($COURSE + 1)
    return
  end
  settextlinetrigger SECTORLINETRIG :SECTORSLINE " > "
  send "^f*"&$DESTINATION&"**q"
  pause
  :SECTORSLINE

  gosub :~wsstsafety~clear
  setvar $LINE CURRENTLINE
  replacetext $LINE ">" " "
  striptext $LINE "("
  striptext $LINE ")"
  setvar $LINE $LINE&" "
  getwordpos $LINE $POS "So what's the point?"
  getwordpos $LINE $POS2 ": ENDINTERROG"
  getwordpos $LINE $POS3 "*** Error - No route within"
  if (($POS > 0) or ($POS2 > 0) or ($POS3 > 0))
    goto :NOPATH
  end
  getwordpos $LINE $POS " sector "
  getwordpos $LINE $POS2 "TO"
  if (($POS <= 0) and ($POS2 <= 0))
    setvar $SECTORS $SECTORS&" "&$LINE
  end
  getwordpos $LINE&" " $POS " "&$DESTINATION&" "
  getwordpos $LINE $POS2 "("&$DESTINATION&")"
  getwordpos $LINE $POS3 "TO"
  if ((($POS > 0) or ($POS2 > 0)) and ($POS3 <= 0))
    goto :GOTSECTORS
  end
  settextlinetrigger SECTORLINETRIG :SECTORSLINE " > "
  settextlinetrigger SECTORLINETRIG2 :SECTORSLINE " "&$DESTINATION&" "
  settextlinetrigger SECTORLINETRIG3 :SECTORSLINE " "&$DESTINATION
  settextlinetrigger SECTORLINETRIG4 :SECTORSLINE "("&$DESTINATION&")"
  settextlinetrigger DONEPATH :SECTORSLINE "So what's the point?"
  settextlinetrigger DONEPATH2 :SECTORSLINE ": ENDINTERROG"

  pause
  :GOTSECTORS

  gosub :~wsstsafety~clear
  setvar $SECTORS $SECTORS&" :::"
  setvar $COURSELENGTH 0
  setvar $INDEX 1
  :KEEPGOING

  getword $SECTORS $COURSE[$INDEX] $INDEX
  while ($COURSE[$INDEX] <> ":::")
    add $COURSELENGTH 1
    add $INDEX 1
    getword $SECTORS $COURSE[$INDEX] $INDEX
  end
  :NOPATH

  if ($COURSELENGTH <= 0)
    setvar $DESTINATION 0
  end
  gosub :~wsstsafety~clear
  return
  :STEAL



  getsectorparameter $SHIP1SECTOR "BUSTED" $ISBUSTED1
  getsectorparameter $SHIP2SECTOR "BUSTED" $ISBUSTED2
  if (($ISBUSTED1 = TRUE) or ($ISBUSTED2 = TRUE))
    return
  end
  if (($ISBUSTED1 <> TRUE) and ($ISBUSTED2 <> TRUE))
    setvar $MAXSTEAL (($player~experience / $game~steal_factor) - 1)
    setvar $SEND ""
    if ($INSHIP1)
      if ($SHIP1EQUIPMENT > 0)
        if (HAGGLE)
          setvar $WSSTSELLPRODUCT "Equipment"
          gosub :SELLCURRENTCARGO
          gosub :~player~quikstats
          if ($player~equipment_holds > 0)
            setvar $switchboard~message "Unable to finish selling Equipment before next steal.*"
            gosub :~switchboard~switchboard
            halt
          end
          setvar $SHIP1EQUIPMENT 0
        else

          setvar $SEND $SEND&"p t * * 0* 0* "
          setvar $SHIP1EQUIPMENT 0
          add $EQUIPATPORT[$SHIP1SECTOR] $SHIP1EQUIPMENT
        end
      end

      if ($SHIP1TOTALHOLDS < $MAXSTEAL)
        setvar $STEAL $SHIP1TOTALHOLDS
      else
        setvar $STEAL $MAXSTEAL
      end

      while ($EQUIPATPORT[$SHIP1SECTOR] < ($STEAL + 20))
        setvar $UPGRADE ($STEAL - $EQUIPATPORT[$SHIP1SECTOR])
        divide $UPGRADE 10
        add $UPGRADE 4
        setvar $SEND $SEND&"o 3"&$UPGRADE&"* * "
        add $EQUIPATPORT[$SHIP1SECTOR] ($UPGRADE * 10)
      end
      setvar $SEND $SEND&"p r * s z 3 "&$STEAL&"* x       "
      setvar $SHIP1EQUIPMENT $STEAL
    else
      if ($SHIP2EQUIPMENT > 0)
        if (HAGGLE)
          setvar $WSSTSELLPRODUCT "Equipment"
          gosub :SELLCURRENTCARGO
          gosub :~player~quikstats
          if ($player~equipment_holds > 0)
            setvar $switchboard~message "Unable to finish selling Equipment before next steal.*"
            gosub :~switchboard~switchboard
            halt
          end
          setvar $SHIP2EQUIPMENT 0
        else

          setvar $SEND $SEND&"p t * * 0* 0* "
          setvar $SHIP2EQUIPMENT 0
          add $EQUIPATPORT[$SHIP2SECTOR] $SHIP2EQUIPMENT
        end
      end

      if ($SHIP2TOTALHOLDS < $MAXSTEAL)
        setvar $STEAL $SHIP2TOTALHOLDS
      else
        setvar $STEAL $MAXSTEAL
      end

      while ($EQUIPATPORT[$SHIP2SECTOR] < ($STEAL + 20))
        setvar $UPGRADE ($STEAL - $EQUIPATPORT[$SHIP2SECTOR])
        divide $UPGRADE 10
        add $UPGRADE 4
        setvar $SEND $SEND&"o 3"&$UPGRADE&"* * "
        add $EQUIPATPORT[$SHIP2SECTOR] ($UPGRADE * 10)
      end
      setvar $SEND $SEND&"p r* s   z3  "&$STEAL&"*  x        "
      setvar $SHIP2EQUIPMENT $STEAL
    end

    if ($INSHIP1)
      setvar $wsst_pending_steal $SHIP1SECTOR
      send $SEND&$WSST_SHIP2&"*  * "
      setvar $INSHIP1 FALSE
    else
      setvar $wsst_pending_steal $SHIP2SECTOR
      send $SEND&$WSST_SHIP1&"*  * "
      setvar $INSHIP1 TRUE
    end
    setvar $player~turns ($player~turns - 2)
    savevar $player~turns

    if ($INSHIP1)
      setvar $LASTSTEAL $SHIP1SECTOR
    else
      setvar $LASTSTEAL $SHIP2SECTOR
    end
  end


  setvar $STAKE (($STEAL - 1) / 11)

  waiton "(R)ob this port, (S)teal product"
  killtrigger 1
  killtrigger 2
  killtrigger 3
  killtrigger 4
  killtrigger 5
  killtrigger 6
  settextlinetrigger 1 :SUCCESS "Success!"
  settextlinetrigger 2 :BUSTDETECTED "Suddenly you're Busted!"
  settextlinetrigger 3 :BUSTED "There aren't that many holds of Equipment at this port!"
  settextlinetrigger 4 :FAKEBUSTED "Do you want instructions (Y/N) [N]?"
  pause
  :SUCCESS

  setvar $wsst_pending_steal 0
  setvar $wsst_resume_guard FALSE
  add $player~experience $STAKE
  savevar $player~experience
  if ($INSHIP1)
    setvar $SHIP2EQUIPMENT 1
    setvar $LASTSTEALROBSECTOR $SHIP2SECTOR
    savevar $LASTSTEALROBSECTOR
  else
    setvar $SHIP1EQUIPMENT 1
    setvar $LASTSTEALROBSECTOR $SHIP1SECTOR
    savevar $LASTSTEALROBSECTOR
  end
  goto :CONTINUE
  :BUSTDETECTED

  gosub :~wsstsafety~clear
  settextlinetrigger 5 :FAKEBUSTED "(You suddenly remember that you were caught stealing here before)"
  settextlinetrigger 6 :FAKEBUSTED "(You realize the guards saw you last time!)"
  settexttrigger 2 :BUSTED "Command [TL="
  pause
  :BUSTED


  if ($INSHIP1)
    subtract $SHIP2TOTALHOLDS $STAKE
    setsectorparameter $SHIP2SECTOR "BUSTED" TRUE
    setvar $LASTBUSTSECTOR $SHIP2SECTOR
    savevar $LASTBUSTSECTOR
    setvar $SHIP2EQUIPMENT 0
  else
    subtract $SHIP1TOTALHOLDS $STAKE
    setsectorparameter $SHIP1SECTOR "BUSTED" TRUE
    setvar $LASTBUSTSECTOR $SHIP1SECTOR
    savevar $LASTBUSTSECTOR
    setvar $SHIP1EQUIPMENT 0
  end
  setvar $wsst_pending_steal 0
  add $NUMBERBUSTED 1
  setvar $BUSTED 1
  gosub :TRANSPORT
  if ($INSHIP1)
    setvar $SHIP1NEEDSPORT TRUE
  else
    setvar $SHIP2NEEDSPORT TRUE
  end
  if ($QUIET = 0)
    send "'<"&$bot~subspace&">[Busted:"&$LASTBUSTSECTOR&"]<"&$bot~subspace&">* "
  end

  goto :CONTINUE
  :FAKEBUSTED

  gosub :~wsstsafety~clear
  setvar $LASTBUSTSECTOR $LASTSTEAL
  setsectorparameter $LASTBUSTSECTOR "BUSTED" TRUE
  setsectorparameter $LASTBUSTSECTOR "FAKEBUST" TRUE
  savevar $LASTBUSTSECTOR
  setvar $wsst_pending_steal 0
  if ($INSHIP1)
    setvar $FAKEBUSTEDSHIP $WSST_SHIP2
    setvar $FAKEBUSTEDISSHIP1 FALSE
    setvar $SHIP2EQUIPMENT 0
  else
    setvar $FAKEBUSTEDSHIP $WSST_SHIP1
    setvar $FAKEBUSTEDISSHIP1 TRUE
    setvar $SHIP1EQUIPMENT 0
  end
  add $NUMBERBUSTED 1
  setvar $BUSTED 1
  gosub :SYNCAFTERSTEALTRANSPORT
  gosub :~player~quikstats
  if ($player~ship_number = $WSST_SHIP1)
    setvar $INSHIP1 TRUE
  elseif ($player~ship_number = $WSST_SHIP2)
    setvar $INSHIP1 FALSE
  end
  if ($player~ship_number <> $FAKEBUSTEDSHIP)
    gosub :TRANSPORT
  end
  if ($FAKEBUSTEDISSHIP1)
    setvar $SHIP1NEEDSPORT TRUE
  else
    setvar $SHIP2NEEDSPORT TRUE
  end
  if ($QUIET = 0)
    send "'<"&$bot~subspace&">[Busted:"&$LASTBUSTSECTOR&"]<"&$bot~subspace&">* "
  end
  gosub :REFURB
  gosub :~player~quikstats
  if ($INSHIP1)
    setvar $SHIP1TOTALHOLDS $player~total_holds
    setvar $SHIP1EQUIPMENT $player~equipment_holds
  else
    setvar $SHIP2TOTALHOLDS $player~total_holds
    setvar $SHIP2EQUIPMENT $player~equipment_holds
  end
  goto :CONTINUE
  :SYNCAFTERSTEALTRANSPORT

  gosub :~wsstsafety~clear
  settextlinetrigger SYNCACCEPTED :SYNCAFTERSTEALACCEPTED "Security code accepted"
  settextlinetrigger SYNCLIST :SYNCAFTERSTEALLIST "--<  Available Ships in Sector >--"
  settexttrigger SYNCCOMMAND :SYNCAFTERSTEALCOMMAND "Command [TL="
  setdelaytrigger SYNCTIMEOUT :SYNCAFTERSTEALDONE 3000
  pause
  :SYNCAFTERSTEALACCEPTED

  gosub :~wsstsafety~clear
  settexttrigger SYNCCOMMAND2 :SYNCAFTERSTEALDONE "Command [TL="
  setdelaytrigger SYNCTIMEOUT2 :SYNCAFTERSTEALDONE 3000
  pause
  :SYNCAFTERSTEALLIST

  gosub :~wsstsafety~clear
  send "q "
  waitfor "Command [TL="
  return
  :SYNCAFTERSTEALCOMMAND

  gosub :~wsstsafety~clear
  settextlinetrigger SYNCACCEPTED2 :SYNCAFTERSTEALACCEPTED "Security code accepted"
  settextlinetrigger SYNCLIST2 :SYNCAFTERSTEALLIST "--<  Available Ships in Sector >--"
  setdelaytrigger SYNCAFTERCOMMAND :SYNCAFTERSTEALDONE 750
  pause
  :SYNCAFTERSTEALDONE

  gosub :~wsstsafety~clear
  return
  :CONTINUE

  killtrigger 1
  killtrigger 2
  killtrigger 3
  killtrigger 4
  killtrigger 5
  killtrigger 6
  return
  :SELLCURRENTCARGO



  setvar $WSSTPORTACTIVE 0
  setvar $WSSTSOLDCARGO FALSE
  send "pt"
  :WSSTSELLWAIT

  settextlinetrigger WSSTSELLSTART1 :WSSTSELLPROGRESS "<Port>"
  settextlinetrigger WSSTSELLSTART2 :WSSTSELLPROGRESS "Docking..."
  settexttrigger WSSTSELLSTART3 :WSSTSELLPROGRESS "Your offer ["
  settexttrigger WSSTSELLSTART4 :WSSTSELLPROGRESS "Our final offer"
  settexttrigger WSSTSELLSTART5 :WSSTSELLPROGRESS "Agreed,"
  settexttrigger WSSTSELLQTY :WSSTSELLQTY "How many holds of "
  if ($WSSTPORTACTIVE = 1)
    settexttrigger WSSTSELLDONE1 :WSSTSELLDONE "Command [TL="
    settexttrigger WSSTSELLDONE2 :WSSTSELLDONE "Citadel command"
  end
  pause
  :WSSTSELLPROGRESS

  gosub :~wsstsafety~clear
  setvar $WSSTPORTACTIVE 1
  goto :WSSTSELLWAIT
  :WSSTSELLQTY

  gosub :~wsstsafety~clear
  setvar $WSSTPORTACTIVE 1
  setvar $WSSTLINE CURRENTLINE
  gosub :HANDLESELLCARGOQTY
  goto :WSSTSELLWAIT
  :WSSTSELLDONE

  gosub :~wsstsafety~clear
  return
  :HANDLESELLCARGOQTY

  setvar $WSSTTRADEPRODUCT "None"
  setvar $WSSTISBUY 0
  setvar $WSSTISSELL 0

  getwordpos $WSSTLINE $WSSTX " do you want to buy "
  if ($WSSTX > 0)
    setvar $WSSTISBUY 1
  else
    setvar $WSSTISSELL 1
  end

  getwordpos $WSSTLINE $WSSTX "Fuel"
  if ($WSSTX > 0)
    setvar $WSSTTRADEPRODUCT "Fuel"
  else
    getwordpos $WSSTLINE $WSSTX "Organics"
    if ($WSSTX > 0)
      setvar $WSSTTRADEPRODUCT "Organics"
    else
      getwordpos $WSSTLINE $WSSTX "Equipment"
      if ($WSSTX > 0)
        setvar $WSSTTRADEPRODUCT "Equipment"
      end
    end
  end

  if ($WSSTISSELL = 1)
    if (($WSSTTRADEPRODUCT = "None") and ($WSSTSELLPRODUCT <> "None"))
      setvar $WSSTTRADEPRODUCT $WSSTSELLPRODUCT
    end

    if ($WSSTTRADEPRODUCT = $WSSTSELLPRODUCT)
      send "*"
      setvar $WSSTSOLDCARGO TRUE
      setvar $WSSTSELLPRODUCT "None"
    else
      send "0*"
    end
    return
  end

  send "0*"
  return
  :GETSSTPORTINFO



  setvar $PORTINFOVALID TRUE
  gosub :ISUSABLESSTPORTCANDIDATE
  if ($CANDIDATEPORTVALID <> TRUE)
    setvar $PORTINFOVALID FALSE
    return
  end
  if ($player~current_sector = $TESTSECTOR)
    gosub :VERIFYCURRENTPORTREADY
    if ($CURRENTPORTREADY <> TRUE)
      setvar $PORTINFOVALID FALSE
      return
    end
  end
  send "* cr*q"
  waiton "What sector is the port in? ["
  :PORTINFO

  killtrigger 1
  killtrigger 2
  killtrigger 3
  killtrigger 4
  settextlinetrigger 1 :GETPORTEQUIP "Equipment  Buying"
  settextlinetrigger 2 :NOEQUIPHERE "I have no information about a port in that sector."
  settextlinetrigger 3 :NOEQUIPHERE "A  Cargo holds     :"
  settexttrigger 4 :NOEQUIPHERE "Command [TL="
  pause
  :NOEQUIPHERE

  gosub :~wsstsafety~clear
  setvar $EQUIPBUY 0
  setvar $EQUIPPERC 0
  setvar $PORTINFOVALID FALSE
  goto :GOTALLPORTINFO
  :GETPORTEQUIP

  gosub :~wsstsafety~clear
  getword CURRENTLINE $EQUIPBUY 3
  getword CURRENTLINE $EQUIPPERC 4
  striptext $EQUIPPERC "%"
  setvar $X 10000
  if (($EQUIPPERC = 0) or ($EQUIPBUY <= 0))
    setvar $PORTINFOVALID FALSE
    setvar $EQUIPATPORT[$TESTSECTOR] ($player~total_holds + 50)
  else
    divide $X $EQUIPPERC
    multiply $X $EQUIPBUY
    divide $X 100
    subtract $X 1
    subtract $X $EQUIPBUY

    if ($X < 0)
      setvar $EQUIPATPORT[$TESTSECTOR] 0
    else
      setvar $EQUIPATPORT[$TESTSECTOR] $X
    end
  end
  setvar $PORTNAME PORT.NAME[$TESTSECTOR]
  lowercase $PORTNAME
  if (($PORTNAME = "build") or (PORT.BUILDTIME[$TESTSECTOR] > 0) or (PORT.CLASS[$TESTSECTOR] = 9))
    setvar $PORTINFOVALID FALSE
    setvar $EQUIPATPORT[$TESTSECTOR] ($player~total_holds + 50)
  end
  :GOTALLPORTINFO

  killtrigger 1
  killtrigger 2
  killtrigger 3
  killtrigger 4

  return
  :ISUSABLESSTPORTCANDIDATE

  setvar $CANDIDATEPORTVALID TRUE
  if (($wsst_unconfirmed_steals[$TESTSECTOR] = TRUE) or (($wsst_resume_guard) and ($wsst_resuming = FALSE) and ($TESTSECTOR = $wsst_resume_lra)))
    setvar $CANDIDATEPORTVALID FALSE
    return
  end
  if ($BUILDINGPORT[$TESTSECTOR] = TRUE)
    setvar $CANDIDATEPORTVALID FALSE
    return
  end
  if ((PORT.CLASS[$TESTSECTOR] <> 2) and ((PORT.CLASS[$TESTSECTOR] <> 3) and (PORT.CLASS[$TESTSECTOR] <> 4)))
    setvar $CANDIDATEPORTVALID FALSE
    return
  end
  if (PORT.BUYEQUIP[$TESTSECTOR] <> TRUE)
    setvar $CANDIDATEPORTVALID FALSE
    return
  end
  setvar $PORTNAME PORT.NAME[$TESTSECTOR]
  lowercase $PORTNAME
  if (($PORTNAME = "build") or (PORT.BUILDTIME[$TESTSECTOR] > 0) or (PORT.CLASS[$TESTSECTOR] = 9))
    setvar $CANDIDATEPORTVALID FALSE
  end
  return
  :VERIFYCURRENTPORTREADY

  setvar $CURRENTPORTREADY TRUE
  gosub :~wsstsafety~clear
  settextlinetrigger WSSTBUILDING :WSSTBUILDING "Under Construction"
  settexttrigger WSSTDISPLAYDONE :WSSTDISPLAYDONE "Command [TL="
  send "d"
  pause
  :WSSTBUILDING

  getword CURRENTLINE $PORTDISPLAYWORD 1
  if (($PORTDISPLAYWORD = "Ports") or ($PORTDISPLAYWORD = "(Under") or ($PORTDISPLAYWORD = "Under"))
    setvar $CURRENTPORTREADY FALSE
    setvar $BUILDINGPORT[$player~current_sector] TRUE
  else
    settextlinetrigger WSSTBUILDING :WSSTBUILDING "Under Construction"
  end
  pause
  :WSSTDISPLAYDONE

  getwordpos CURRENTLINE $PORTPROMPTPOS "Command [TL="
  if ($PORTPROMPTPOS <> 1)
    settexttrigger WSSTDISPLAYDONE :WSSTDISPLAYDONE "Command [TL="
    pause
  end
  gosub :~wsstsafety~clear
  return
  :REFURB



  setvar $TWARP_REFURB_SUCCESS FALSE
  setvar $REFURBPORT $FURBING
  gosub :CHOOSENEARBYCLASS0REFURB
  if ($NEARCLASS0PORT > 0)
    setvar $REFURBPORT $NEARCLASS0PORT
  end
  if (($player~twarp_type <> "No") and ($REFURBPORT = $map~stardock))

    gosub :TWARPREFURB
    gosub :~player~quikstats
  end

  if ($TWARP_REFURB_SUCCESS <> TRUE)
    if ($REFURBPORT <> 0)
      setvar $MOWINTOSECTOR $REFURBPORT
    else
      setvar $MOWINTOSECTOR $REFURBPORT
    end
    if ($ULTRASAFE)
      :TRYSAFEMOWAGAINREFURB

      gosub :SAFEMOWINTOSECTOR
      if ($ISSAFE = FALSE)
        goto :TRYSAFEMOWAGAINREFURB
      end
    else
      gosub :MOWINTOSECTOR
    end
    gosub :~player~quikstats
    if ($player~current_sector = $REFURBPORT)
      if ($REFURBPORT <> $map~stardock)
        send "p ty"
        waiton "A  Cargo holds     :"
        getword CURRENTLINE $HOLDSPRICE 5
        getword CURRENTLINE $HOLDSTOBUY 10
        setvar $BEFOREFURBCREDITS $player~credits
        setvar $player~credits ($player~credits - ($HOLDSPRICE * $HOLDSTOBUY))
        if ($player~credits > $CASH_TO_HOLD_ONTO)
          if ($REFURBFIGHTERS)
            waiton "B  Fighters        :"
            getword CURRENTLINE $FIGPRICE 4
            getword CURRENTLINE $FIGSTOBUY 8
          else
            setvar $FIGSTOBUY 0
          end
          if ($REFURBSHIELDS)
            waiton "C  Shield Points   :"
            getword CURRENTLINE $SHIELDPRICE 5
            getword CURRENTLINE $player~shieldstobuy 9
          else
            setvar $player~shieldstobuy 0
          end
          if ($FIGSTOBUY > 0)
            if (($FIGPRICE * $FIGSTOBUY) > ($player~credits - $CASH_TO_HOLD_ONTO))
              setvar $FIGSTOBUY (($player~credits - $CASH_TO_HOLD_ONTO) / $FIGPRICE)
            end
            setvar $player~credits ($player~credits - ($FIGPRICE * $FIGSTOBUY))
          end
          if ($player~shieldstobuy > 0)
            if (($SHIELDPRICE * $player~shieldstobuy) > ($player~credits - $CASH_TO_HOLD_ONTO))
              setvar $player~shieldstobuy (($player~credits - $CASH_TO_HOLD_ONTO) / $SHIELDPRICE)
            end
            setvar $player~credits ($player~credits - ($SHIELDPRICE * $player~shieldstobuy))
          end
        else
          setvar $FIGSTOBUY 0
          setvar $player~shieldstobuy 0
        end
        send "a "&$HOLDSTOBUY&"* y b "&$FIGSTOBUY&"* c "&$player~shieldstobuy&"* q q q z n * "
        return
      end
      send "p s g y g q "
    end
  end


  if ($player~current_sector = $REFURBPORT)
    gosub :~wsstsafety~clear
    send " s p"
    waiton "A  Cargo holds     :"
    getword CURRENTLINE $HOLDSPRICE 5
    getword CURRENTLINE $HOLDSTOBUY 10
    setvar $BEFOREFURBCREDITS $player~credits
    if ($player~credits > $CASH_TO_HOLD_ONTO)
      if ($REFURBFIGHTERS)
        waiton "B  Fighters        :"
        getword CURRENTLINE $FIGPRICE 4
        getword CURRENTLINE $FIGSTOBUY 8
      else
        setvar $FIGSTOBUY 0
      end
      if ($REFURBSHIELDS)
        waiton "C  Shield Points   :"
        getword CURRENTLINE $SHIELDPRICE 5
        getword CURRENTLINE $player~shieldstobuy 9
      else
        setvar $player~shieldstobuy 0
      end
      if ($HOLDSTOBUY > 0)
        if (($HOLDSPRICE * $HOLDSTOBUY) > ($player~credits - $CASH_TO_HOLD_ONTO))
          setvar $HOLDSTOBUY (($player~credits - $CASH_TO_HOLD_ONTO) / $HOLDSPRICE)
        end
        setvar $player~credits ($player~credits - ($HOLDSPRICE * $HOLDSTOBUY))
      end
      if ($FIGSTOBUY > 0)
        if (($FIGPRICE * $FIGSTOBUY) > ($player~credits - $CASH_TO_HOLD_ONTO))
          setvar $FIGSTOBUY (($player~credits - $CASH_TO_HOLD_ONTO) / $FIGPRICE)
        end
        setvar $player~credits ($player~credits - ($FIGPRICE * $FIGSTOBUY))
      end
      if ($player~shieldstobuy > 0)
        if (($SHIELDPRICE * $player~shieldstobuy) > ($player~credits - $CASH_TO_HOLD_ONTO))
          setvar $player~shieldstobuy (($player~credits - $CASH_TO_HOLD_ONTO) / $SHIELDPRICE)
        end
        setvar $player~credits ($player~credits - ($SHIELDPRICE * $player~shieldstobuy))
      end
    else
      setvar $FIGSTOBUY 0
      setvar $player~shieldstobuy 0
      setvar $HOLDSTOBUY 0
    end
    send "a "&$HOLDSTOBUY&"* y b "&$FIGSTOBUY&"* c "&$player~shieldstobuy&"* q q h "
    waitfor "<Hardware Emporium>"
    if ($DROPLIMPS)
      send "L"
      waitfor "How many mines do you want"
      gettext CURRENTLINE $BUY "(Max" ") ["
      striptext $BUY " "
      send $BUY&"*"
      waitfor "<Hardware Emporium>"
    end
    if ($DROPARMIDS)
      send "M"
      waitfor "How many mines do you want"
      gettext CURRENTLINE $BUY "(Max" ") ["
      striptext $BUY " "
      send $BUY&"*"
      waitfor "<Hardware Emporium>"
    end

    send "/"
    waitfor #179&"Figs"
    gettext CURRENTLINE $player~credits #179&"Creds" #179&"Figs"
    striptext $player~credits " "
    striptext $player~credits ","

    setvar $SPENTCREDITS ($SPENTCREDITS + ($BEFOREFURBCREDITS - $player~credits))
    setvar $player~fighterspurchased ($player~fighterspurchased + $FIGSTOBUY)
    setvar $player~shieldspurchased ($player~shieldspurchased + $player~shieldstobuy)
  else
    send "'Something bad happened on refurb, I am probably in big trouble. [Temp error message until saveme implemented]*"
  end
  if ($TWARP_REFURB_SUCCESS = TRUE)
    send " q q * "
    waitfor "Command [TL="
    setvar $player~warpto $START_SECTOR
    gosub :~move~twarp
    if ($player~twarpsuccess = FALSE)
      gosub :~player~quikstats
      if ($player~current_sector = $map~stardock)
        gosub :RECOVERDOCKREFURB
        if ($DOCKREFURBRECOVERED <> TRUE)
          setvar $switchboard~message "Twarp Error, Should be Hiding on Dock!*"
          gosub :~switchboard~switchboard
          send "*"
          halt
        end
        return
      end
    end
    send "j y * "
    waitfor "Command [TL="
  else
    :DONENORMALFURB
    setvar $TWARP_REFURB_SUCCESS FALSE
    send " Q Q "
  end
  return
  :RECOVERDOCKREFURB

  setvar $DOCKREFURBRECOVERED FALSE
  gosub :~player~quikstats
  if ($player~current_sector <> $map~stardock)
    return
  end
  if ($INSHIP1)
    setvar $SHIP1SECTOR $map~stardock
  else
    setvar $SHIP2SECTOR $map~stardock
  end
  gosub :FINDSHIP
  if ($DESTINATION <= 0)
    return
  end
  setarray $DOCKREFURBCHECKED SECTORS
  setarray $DOCKREFURBQUEUE SECTORS
  setarray $DOCKREFURBHOP SECTORS
  setvar $DOCKREFURBBOTTOM 1
  setvar $DOCKREFURBTOP 1
  setvar $DOCKREFURBSECTOR 0
  setvar $DOCKREFURBQUEUE[1] $map~stardock
  setvar $dockrefurbchecked[$map~stardock] 1
  while (($DOCKREFURBBOTTOM <= $DOCKREFURBTOP) and ($DOCKREFURBSECTOR = 0))
    setvar $TESTSECTOR $DOCKREFURBQUEUE[$DOCKREFURBBOTTOM]
    if ($TESTSECTOR <> $map~stardock)
      gosub :DOCKREFURBCANDIDATE
    end
    if (($DOCKREFURBSECTOR = 0) and ($DOCKREFURBHOP[$TESTSECTOR] < $TRANSPORTRANGE))
      setvar $DOCKREFURBWARP 1
      while (SECTOR.WARPS[$TESTSECTOR][$DOCKREFURBWARP] > 0)
        setvar $DOCKREFURBNEXT SECTOR.WARPS[$TESTSECTOR][$DOCKREFURBWARP]
        if ($DOCKREFURBCHECKED[$DOCKREFURBNEXT] = 0)
          setvar $DOCKREFURBCHECKED[$DOCKREFURBNEXT] 1
          add $DOCKREFURBTOP 1
          setvar $DOCKREFURBQUEUE[$DOCKREFURBTOP] $DOCKREFURBNEXT
          setvar $DOCKREFURBHOP[$DOCKREFURBNEXT] ($DOCKREFURBHOP[$TESTSECTOR] + 1)
        end
        add $DOCKREFURBWARP 1
      end
    end
    add $DOCKREFURBBOTTOM 1
  end
  if ($DOCKREFURBSECTOR <= 0)
    return
  end
  setvar $CHECKSECTOR $DOCKREFURBSECTOR
  gosub :VERIFYSECTORADJDOCK
  if ($SECTORADJDOCK)
    setvar $MOWINTOSECTOR $DOCKREFURBSECTOR
    gosub :MOWINTOSECTOR
  else
    setvar $player~warpto $DOCKREFURBSECTOR
    gosub :~move~twarp
    if ($player~twarpsuccess <> TRUE)
      return
    end
  end
  send "j y * "
  waitfor "Command [TL="
  gosub :~player~quikstats
  if ($player~current_sector <> $DOCKREFURBSECTOR)
    return
  end
  setvar $TESTSECTOR $DOCKREFURBSECTOR
  gosub :GETSSTPORTINFO
  if ($PORTINFOVALID <> TRUE)
    return
  end
  if ($INSHIP1)
    setvar $SHIP1SECTOR $DOCKREFURBSECTOR
    setvar $SHIP1NEEDSPORT FALSE
    setvar $SHIP1TOTALHOLDS $player~total_holds
    setvar $SHIP1EQUIPMENT $player~equipment_holds
    setvar $SHIP2NEEDSPORT TRUE
  else
    setvar $SHIP2SECTOR $DOCKREFURBSECTOR
    setvar $SHIP2NEEDSPORT FALSE
    setvar $SHIP2TOTALHOLDS $player~total_holds
    setvar $SHIP2EQUIPMENT $player~equipment_holds
    setvar $SHIP1NEEDSPORT TRUE
  end
  setvar $DOCKREFURBRECOVERED TRUE
  setvar $switchboard~message "Recovered from dock refurb at sector "&$DOCKREFURBSECTOR&".*"
  gosub :~switchboard~switchboard
  return
  :DOCKREFURBCANDIDATE

  setvar $CANDIDATEOK TRUE
  gosub :ISUSABLESSTPORTCANDIDATE
  if ($CANDIDATEPORTVALID <> TRUE)
    setvar $CANDIDATEOK FALSE
  end
  getsectorparameter $TESTSECTOR "BUSTED" $ISBUSTED
  if ($ISBUSTED = TRUE)
    setvar $CANDIDATEOK FALSE
  end
  if ($TESTSECTOR = $DESTINATION)
    setvar $CANDIDATEOK FALSE
  end
  setvar $wsstsafety~planetsector $TESTSECTOR
  gosub :~wsstsafety~checkplanets
  if ($CONTAINSSHIELDEDPLANET)
    setvar $CANDIDATEOK FALSE
  end
  setvar $FIGOWNER SECTOR.FIGS.OWNER[$TESTSECTOR]
  setvar $FIGCOUNT SECTOR.FIGS.QUANTITY[$TESTSECTOR]
  setvar $wsstsafety~fightersector $TESTSECTOR
  setvar $wsstsafety~fighterlimit $SAFEFIGHTERLEVEL
  gosub :~wsstsafety~sectorfighters
  if ($wsstsafety~fightersafe <> TRUE)
    setvar $CANDIDATEOK FALSE
  end
  getsectorparameter $TESTSECTOR "FIGSEC" $ISFIGGED
  setvar $CHECKSECTOR $TESTSECTOR
  gosub :VERIFYSECTORADJDOCK
  if (($ISFIGGED <> TRUE) and ($SECTORADJDOCK <> TRUE))
    setvar $CANDIDATEOK FALSE
  end
  getdistance $DIST1 $TESTSECTOR $DESTINATION
  getdistance $DIST2 $DESTINATION $TESTSECTOR
  if (($DIST1 <= 0) or ($DIST2 <= 0) or ($DIST1 > $TRANSPORTRANGE) or ($DIST2 > $TRANSPORTRANGE))
    setvar $CANDIDATEOK FALSE
  end
  if ($CANDIDATEOK)
    setvar $DOCKREFURBSECTOR $TESTSECTOR
  end
  return
  :SAFEMOWINTOSECTOR



  setvar $ISSAFE TRUE
  setvar $DESTINATION $MOWINTOSECTOR
  gosub :GETCOURSE
  setvar $J 2
  setvar $RESULT ""
  while (($J <= $COURSELENGTH) and $ISSAFE)
    setvar $NEXTSAFESECTOR $COURSE[$J]
    gosub :~wsstsafety~scan
    if ($wsstsafety~alienfigs[$NEXTSAFESECTOR] > $player~fighters)
      echo "*Avoiding stronger aliens in sector " $NEXTSAFESECTOR "*"
      send "c v"&$NEXTSAFESECTOR&"*q "
      setvar $ISSAFE FALSE
      return
    end

    setvar $MINESAFE TRUE
    setvar $FIGSSAFE (SECTOR.FIGS.QUANTITY[$NEXTSAFESECTOR] <= 0) or (SECTOR.FIGS.OWNER[$NEXTSAFESECTOR] = "yours") or (SECTOR.FIGS.OWNER[$NEXTSAFESECTOR] = "belong to your Corp")
    setvar $planet~planetsafe (SECTOR.PLANETCOUNT[$NEXTSAFESECTOR] <= 0) or ($NEXTSAFESECTOR = $map~stardock) or ($NEXTSAFESECTOR <= 10)
    setvar $NAVHAZSAFE TRUE
    setvar $DENSITYSAFE TRUE
    setvar $player~limpetsafe TRUE
    if ($DENSITYSAFE or ($player~limpetssafe and ($FIGSSAFE and ($MINESSAFE and ($NAVHAZSAFE and $planet~planetsafe)))))
      setvar $RESULT $RESULT&"m "&$COURSE[$J]&"* "
      if (($COURSE[$J] > 10) and ($COURSE[$J] <> STARDOCK))
        setvar $RESULT $RESULT&"za"&$ship~ship_max_attack&"* * "
      end
    else
      setvar $RESULT $RESULT&"c v"&$NEXTSAFESECTOR&"*q "
      setvar $ISSAFE FALSE
      send $RESULT
      return
    end
    if (($COURSE[$J] > 10) and (($COURSE[$J] <> STARDOCK) and ($J > 2)))
      setvar $RESULT $RESULT&"f z 1* z c d * "
      setsectorparameter $COURSE[$J] "FIGSEC" TRUE
      if ($DROPLIMPS)
        setvar $RESULT $RESULT&"  H  2  Z  3*  Z C  *  "
      end
      if ($DROPARMIDS)
        setvar $RESULT $RESULT&"  H  1  Z  3*  Z C  *  "
      end
    end
    setvar $RESULT $RESULT&"  /"
    send $RESULT
    waitfor #179&"Turns"
    add $J 1
  end
  return
  :MOWINTOSECTOR



  setvar $DESTINATION $MOWINTOSECTOR
  gosub :GETCOURSE
  setvar $J 2
  setvar $RESULT ""
  while ($J <= $COURSELENGTH)
    setvar $RESULT $RESULT&"m"&$COURSE[$J]&"* "
    if (($COURSE[$J] > 10) and ($COURSE[$J] <> STARDOCK))
      setvar $RESULT $RESULT&"za"&$ship~ship_max_attack&"* * "
    end
    if (($DROPFIGS = TRUE) and (($COURSE[$J] > 10) and (($COURSE[$J] <> STARDOCK) and ($J > 2))))
      setvar $FIG_DROP 1
      if ($X100)
        if ($player~fighters > 1000)
          setvar $FIG_DROP 100
          setvar $player~fighters ($player~fighters - 100)
        end
      elseif ($X1000)
        if ($player~fighters > 10000)
          setvar $FIG_DROP 1000
          setvar $player~fighters ($player~fighters - 1000)
        end
      end
      setvar $RESULT $RESULT&"f  z  "&$FIG_DROP&"* z  c  d  *  "
      setsectorparameter $COURSE[$J] "FIGSEC" TRUE
    end

    if ($DROPLIMPS)
      setvar $RESULT $RESULT&"  H  2  Z  3*  Z C  *  "
      setsectorparameter $COURSE[$J] "LIMPSEC" TRUE
    end
    if ($DROPARMIDS)
      setvar $RESULT $RESULT&"  H  1  Z  3*  Z C  *  "
      setsectorparameter $COURSE[$J] "MINESEC" TRUE
    end

    add $J 1
  end
  send $RESULT
  return
  :DROPCASHATBASE



  if ($player~credits >= $DROPCASHLIMIT)
    setvar $CASHDROPAMOUNT $DROPCASHLIMIT
    if (($player~credits - $CASHDROPAMOUNT) < $CASH_TO_HOLD_ONTO)
      return
    end
    setvar $MOWINTOSECTOR $CASHDROPSECTOR
    if ($ULTRASAFE)
      :TRYSAFEMOWAGAIN

      gosub :SAFEMOWINTOSECTOR
      if ($ISSAFE = FALSE)
        goto :TRYSAFEMOWAGAIN
      end
    else
      gosub :MOWINTOSECTOR
    end
    gosub :~player~quikstats
    if ($player~current_sector = $CASHDROPSECTOR)
      send "l "&$CASHDROPPLANET&"* c t t "&$CASHDROPAMOUNT&"* qq* "

      add $CASHDEPOSITED $CASHDROPAMOUNT
      subtract $player~credits $CASHDROPAMOUNT
      gosub :DISPLAYCREDITS
      if ($INSHIP1)
        setvar $SHIP1SECTOR $player~current_sector
        setvar $SHIP1NEEDSPORT TRUE
      else
        setvar $SHIP2SECTOR $player~current_sector
        setvar $SHIP2NEEDSPORT TRUE
      end
    else
      send "'Something bad happened on mow, I am probably in big trouble. [Temp error message until saveme implemented]*"
    end
  end
  return
  :DISPLAYCREDITS



  setvar $FORMATTEDDEPOSITEDCREDITS ""
  setvar $SPENTCREDITS2 $CASHDEPOSITED
  getlength $SPENTCREDITS2 $LENGTH
  while ($LENGTH > 3)
    cuttext $SPENTCREDITS2 $SNIPPET ($LENGTH - 2) 9999
    cuttext $SPENTCREDITS2 $SPENTCREDITS2 1 ($LENGTH - 3)
    getlength $SPENTCREDITS2 $LENGTH
    setvar $FORMATTEDDEPOSITEDCREDITS ","&$SNIPPET&$FORMATTEDDEPOSITEDCREDITS
  end
  setvar $FORMATTEDDEPOSITEDCREDITS $SPENTCREDITS2&$FORMATTEDDEPOSITEDCREDITS

  setvar $FORMATTEDONHANDCREDITS ""
  setvar $SPENTCREDITS2 $player~credits
  getlength $SPENTCREDITS2 $LENGTH
  while ($LENGTH > 3)
    cuttext $SPENTCREDITS2 $SNIPPET ($LENGTH - 2) 9999
    cuttext $SPENTCREDITS2 $SPENTCREDITS2 1 ($LENGTH - 3)
    getlength $SPENTCREDITS2 $LENGTH
    setvar $FORMATTEDONHANDCREDITS ","&$SNIPPET&$FORMATTEDONHANDCREDITS
  end
  setvar $FORMATTEDONHANDCREDITS $SPENTCREDITS2&$FORMATTEDONHANDCREDITS

  setvar $FORMATTEDSPENTCREDITS ""
  setvar $SPENTCREDITS2 $SPENTCREDITS
  getlength $SPENTCREDITS2 $LENGTH
  while ($LENGTH > 3)
    cuttext $SPENTCREDITS2 $SNIPPET ($LENGTH - 2) 9999
    cuttext $SPENTCREDITS2 $SPENTCREDITS2 1 ($LENGTH - 3)
    getlength $SPENTCREDITS2 $LENGTH
    setvar $FORMATTEDSPENTCREDITS ","&$SNIPPET&$FORMATTEDSPENTCREDITS
  end
  setvar $FORMATTEDSPENTCREDITS $SPENTCREDITS2&$FORMATTEDSPENTCREDITS

  setvar $FORMATTEDFIGHTERS ""
  setvar $SPENTCREDITS2 $player~fighterspurchased
  getlength $SPENTCREDITS2 $LENGTH
  while ($LENGTH > 3)
    cuttext $SPENTCREDITS2 $SNIPPET ($LENGTH - 2) 9999
    cuttext $SPENTCREDITS2 $SPENTCREDITS2 1 ($LENGTH - 3)
    getlength $SPENTCREDITS2 $LENGTH
    setvar $FORMATTEDFIGHTERS ","&$SNIPPET&$FORMATTEDFIGHTERS
  end
  setvar $FORMATTEDFIGHTERS $SPENTCREDITS2&$FORMATTEDFIGHTERS

  setvar $FORMATTEDSHIELDS ""
  setvar $SPENTCREDITS2 $player~shieldspurchased
  getlength $SPENTCREDITS2 $LENGTH
  while ($LENGTH > 3)
    cuttext $SPENTCREDITS2 $SNIPPET ($LENGTH - 2) 9999
    cuttext $SPENTCREDITS2 $SPENTCREDITS2 1 ($LENGTH - 3)
    getlength $SPENTCREDITS2 $LENGTH
    setvar $FORMATTEDSHIELDS ","&$SNIPPET&$FORMATTEDSHIELDS
  end
  setvar $FORMATTEDSHIELDS $SPENTCREDITS2&$FORMATTEDSHIELDS

  add $PORTAVERAGE $CASHDEPOSITED
  add $PORTAVERAGE $player~credits
  add $PORTAVERAGE $SPENTCREDITS
  subtract $PORTAVERAGE $STARTCASH
  if ($NUMBERBUSTED = 0)
    setvar $NUMBERBUSTED 1
  end
  divide $PORTAVERAGE $NUMBERBUSTED

  setvar $FORMATTEDPORTAVERAGE ""
  setvar $SPENTCREDITS2 $PORTAVERAGE
  getlength $SPENTCREDITS2 $LENGTH
  while ($LENGTH > 3)
    cuttext $SPENTCREDITS2 $SNIPPET ($LENGTH - 2) 9999
    cuttext $SPENTCREDITS2 $SPENTCREDITS2 1 ($LENGTH - 3)
    getlength $SPENTCREDITS2 $LENGTH
    setvar $FORMATTEDPORTAVERAGE ","&$SNIPPET&$FORMATTEDPORTAVERAGE
  end
  setvar $FORMATTEDPORTAVERAGE $SPENTCREDITS2&$FORMATTEDPORTAVERAGE

  setvar $WINDOW_CONTENT "*    Cash Deposited: "&$FORMATTEDDEPOSITEDCREDITS&"*  Busted xxB Ports: "&$NUMBERBUSTED&"*  Credits per Port: "&$FORMATTEDPORTAVERAGE&"*   Fighters bought: "&$FORMATTEDFIGHTERS&"*    Shields bought: "&$FORMATTEDSHIELDS&"*"

  setwindowcontents "CASH" $WINDOW_CONTENT
  replacetext $WINDOW_CONTENT "*" "[][]"
  savevar $WINDOW_CONTENT

  return
  :ENDSST



  gosub :~wsstsafety~clear
  send "q q q q  * * * "
  gosub :~haggle~restoreautohaggle
  setvar $switchboard~message "World SST has completed, make sure you pick up the bot and its ships.*"
  gosub :~switchboard~switchboard
  halt
  :FINDSHIP

  setvar $FOUND1 0
  setvar $FOUND2 0
  setvar $FOUND1HOPS -1
  setvar $FOUND2HOPS -1
  send "czq"
  waiton "---------------------------------"
  :NEXTSHIP

  settextlinetrigger SHIPS :SHIPS
  pause
  :SHIPS

  getword CURRENTLINE $SHIPNUM 1
  isnumber $TST $SHIPNUM
  if ($TST <> 0)
    getword CURRENTLINE $SHIPSECTORWORD 2
    getwordpos $SHIPSECTORWORD $SHIPMARKER "+"
    if ($SHIPMARKER > 0)
      getword CURRENTLINE $SHIPHOPS 6
    else
      getword CURRENTLINE $SHIPHOPS 7
    end
    isnumber $TST $SHIPHOPS
    if ($TST = 0)
      setvar $SHIPHOPS -1
    end
    if ($SHIPNUM = $WSST_SHIP2)
      setvar $FOUND2 CURRENTLINE
      replacetext $FOUND2 "+" " "
      getword $FOUND2 $FOUND2 2
      setvar $FOUND2HOPS $SHIPHOPS
    elseif ($SHIPNUM = $WSST_SHIP1)
      setvar $FOUND1 CURRENTLINE
      replacetext $FOUND1 "+" " "
      getword $FOUND1 $FOUND1 2
      setvar $FOUND1HOPS $SHIPHOPS
    end
    goto :NEXTSHIP
  end
  send "      "
  if ($INSHIP1)
    setvar $DESTINATION $FOUND2
    setvar $DIST1 $FOUND2HOPS
  else
    setvar $DESTINATION $FOUND1
    setvar $DIST1 $FOUND1HOPS
  end
  gosub :~player~quikstats
  if ($FINDSHIPFORTRANSPORT)
    setvar $FINDSHIPFORTRANSPORT FALSE
    return
  end

  if ($DIST1 < 0)
    setvar $RANGEFROM $player~current_sector
    setvar $RANGETO $DESTINATION
    gosub :GETRANGEDISTANCE
    setvar $DIST1 $RANGEDIST
  end
  setvar $RANGEFROM $DESTINATION
  setvar $RANGETO $player~current_sector
  gosub :GETRANGEDISTANCE
  setvar $DIST2 $RANGEDIST
  return
  :CHECKSSTPORTRANGE

  if ($TRANSPORTRANGE <= 0)
    return
  end
  if ($INSHIP1)
    setvar $OTHERSECTOR $SHIP2SECTOR
  else
    setvar $OTHERSECTOR $SHIP1SECTOR
  end
  setvar $RANGEFROM $TESTSECTOR
  setvar $RANGETO $OTHERSECTOR
  setvar $RANGEPASS 1
  while ($RANGEPASS <= 2)
    gosub :GETRANGEDISTANCE
    if (($RANGEDIST < 0) or ($RANGEDIST > $TRANSPORTRANGE))
      setvar $CANDIDATEPORTVALID FALSE
      return
    end
    setvar $RANGEFROM $OTHERSECTOR
    setvar $RANGETO $TESTSECTOR
    add $RANGEPASS 1
  end
  return
  :GETRANGEDISTANCE

  setvar $RANGEDIST -1
  if (($RANGEFROM <= 0) or ($RANGETO <= 0))
    return
  end
  getdistance $RANGEDIST $RANGEFROM $RANGETO
  if ($RANGEDIST >= 0)
    return
  end
  setvar $RANGEDIST -1
  settextlinetrigger RANGEPATH :RANGEPATH "The shortest path ("
  settextlinetrigger RANGENOPATH :RANGENOPATH "No route within"
  settextlinetrigger RANGEPLOTDONE :RANGEPLOTDONE "Command [TL="
  send "cf"&$RANGEFROM&"*"&$RANGETO&"*q"
  pause
  :RANGEPATH

  getword CURRENTLINE $RANGEDIST 4
  striptext $RANGEDIST "("
  killtrigger RANGENOPATH
  pause
  :RANGENOPATH

  killtrigger RANGEPATH
  send "yq"
  pause
  :RANGEPLOTDONE

  killtrigger RANGEPATH
  killtrigger RANGENOPATH
  killtrigger RANGEPLOTDONE
  return
  :TWARPREFURB




  setvar $I 1
  setvar $START_SECTOR $player~current_sector
  setvar $WEAREADJDOCK FALSE
  while ($I <= SECTOR.WARPCOUNT[$START_SECTOR])
    setvar $ADJ_START SECTOR.WARPS[$START_SECTOR][$I]
    if ($ADJ_START = $map~stardock)
      setvar $WEAREADJDOCK TRUE
    end
    add $I 1
  end

  echo "**"&ANSI_14&"Please Stand By"&ANSI_15&" - Calculating Distances...**"
  getdistance $DIST1 $START_SECTOR $map~stardock

  if ($DIST1 <= 0)
    setvar $switchboard~message "Insufficient Warp Data Plotting Course to Dock*"
    gosub :~switchboard~switchboard
    send "*"
    halt
  end

  getdistance $DIST2 $map~stardock $START_SECTOR
  if ($DIST2 <= 0)
    setvar $switchboard~message "Insufficient Warp Data Plotting Return Course From Dock*"
    gosub :~switchboard~switchboard
    send "*"
    halt
  end

  setvar $ORE_REQ (($DIST1 + $DIST2) * 3)

  if ($player~ore_holds < $ORE_REQ)


    send "*"
    gosub :GETSOMEFUEL
    gosub :~player~quikstats
    setvar $I 1
    setvar $WEAREADJDOCK FALSE
    while ($I <= SECTOR.WARPCOUNT[$player~current_sector])
      setvar $ADJ_START SECTOR.WARPS[$player~current_sector][$I]
      if ($ADJ_START = $map~stardock)
        setvar $WEAREADJDOCK TRUE
      end
      add $I 1
    end
    getdistance $DIST1 $player~current_sector $map~stardock
    if ($DIST1 <= 0)
      setvar $switchboard~message "Insufficient Warp Data Plotting Course to Dock*"
      gosub :~switchboard~switchboard
      send "*"
      halt
    end
    setvar $ORE_REQ (($DIST1 + $DIST2) * 3)
    if ($player~ore_holds < $ORE_REQ)
      setvar $switchboard~message "Not Enough ORE In Holds To Make Round Trip.  Needs "&$ORE_REQ&".*"
      gosub :~switchboard~switchboard
      send "*"
      halt
    end
  end

  if (($player~alignment < 1000) and ($WEAREADJDOCK = FALSE))
    setvar $RED_ADJ 0
    gosub :FINDJUMPSECTOR
    if ($RED_ADJ = 0)
      gosub :CHOOSECLASS0FIGFALLBACK
      if ($CLASS0FALLBACKPORT > 0)
        setvar $REFURBPORT $CLASS0FALLBACKPORT
        return
      end
      waitfor "Command [TL="


      send "*"
      return
    end
  end

  if ($player~alignment >= 1000)
    if ($WEAREADJDOCK)
      send "^F"&$map~stardock&"*"&$START_SECTOR&"*Q/ "
    else
      send "^F"&$player~current_sector&"*"&$map~stardock&"*F"&$map~stardock&"*"&$START_SECTOR&"*Q/ "
    end
  else
    if ($WEAREADJDOCK)
      send "^F"&$map~stardock&"*"&$START_SECTOR&"*Q/ "
    else
      send "^F"&$player~current_sector&"*"&$RED_ADJ&"*F"&$map~stardock&"*"&$START_SECTOR&"*Q/ "
    end
  end
  settextlinetrigger NOJOY :NOJOY "*** Error - No route within"
  settextlinetrigger CONT :CONT ": ENDINTERROG"
  pause
  :NOJOY

  gosub :~wsstsafety~clear
  setvar $switchboard~message "Cannot Find Path to StarDock!*"
  gosub :~switchboard~switchboard
  send "*"
  halt
  :CONT

  gosub :~wsstsafety~clear
  settexttrigger ROUTENAVPROMPT :ROUTENAVPROMPT "Choose NavPoint (?=Help)"
  settexttrigger ROUTECMDPROMPT :ROUTECMDPROMPT "Command [TL="
  setdelaytrigger ROUTEPROMPTDELAY :ROUTEPROMPTDELAY 1000
  pause
  :ROUTENAVPROMPT

  gosub :~wsstsafety~clear
  send "q"
  waitfor "Command [TL="
  goto :LATENCY_DELAY
  :ROUTECMDPROMPT

  gosub :~wsstsafety~clear
  goto :LATENCY_DELAY
  :ROUTEPROMPTDELAY

  gosub :~wsstsafety~clear
  waitfor "Command [TL="
  :LATENCY_DELAY

  if ($player~twarp_type = "No")
    setvar $switchboard~message "Must Have Twarp 1 or 2*"
    gosub :~switchboard~switchboard
    send "*"
    halt
  end

  if ($player~unlimitedgame = 0)
    gosub :TURNSREQUIRED
    if ($TURNSREQUIRED > CURRENTTURNS)
      setvar $switchboard~message "Not Enough Turns. "&$TURNSREQUIRED&", Required*"
      gosub :~switchboard~switchboard
      send "*"
      halt
    end
    if ($TURNSREQUIRED <= CURRENTTURNS)
      setvar $TMP (CURRENTTURNS - $TURNSREQUIRED)
      if ($TMP <= $bot~bot_turn_limit)
        setvar $switchboard~message "Proceeding Will Leave Fewer Than "&$bot~bot_turn_limit&" Turns!*"
        gosub :~switchboard~switchboard
        send "*"
        halt
      end
    end
  end
  send " C R "&$map~stardock&"*Q "
  settextlinetrigger ITSALIVE :ITSALIVE "Items     Status  Trading % of max OnBoard"
  settextlinetrigger NOSOUPFORME :NOSOUPFORME "I have no information about a port in that sector"
  pause
  :NOSOUPFORME

  gosub :~wsstsafety~clear
  setvar $switchboard~message "StarDock appears to have been Blown Up!*"
  gosub :~switchboard~switchboard
  send "*"
  halt
  :ITSALIVE

  gosub :~wsstsafety~clear
  waitfor "(?="
  setvar $MSG ""
  if ((CURRENTALIGNMENT >= 1000) and ($WEAREADJDOCK = FALSE))
    setvar $WARPTO $map~stardock
    gosub :DOTWARP
  elseif (($WEAREADJDOCK = FALSE) and ($RED_ADJ <> 0))
    setvar $WARPTO $RED_ADJ
    gosub :DOTWARP
  else
    send "q q *  m "&$map~stardock&"*  *  P  S G Y G Q "
    setvar $TWARP_REFURB_SUCCESS TRUE
  end
  if ($MSG = "")
    waitfor "You leave the Galactic Bank."
  else
    setvar $switchboard~message "Unknown Problem Detected. Check TA!*"
    gosub :~switchboard~switchboard
    send "*"
    halt
  end
  gosub :~player~quikstats

  return
  :GETSOMEFUEL



  gosub :~player~quikstats
  setvar $FUELNEEDED ($ORE_REQ - $player~ore_holds)
  if ($FUELNEEDED < 1)
    return
  end
  setvar $BOTTOM 1
  setvar $TOP 1
  setarray $CHECKED SECTORS
  setvar $QUE[1] $player~current_sector
  setvar $checked[$player~current_sector] 1
  setvar $A 1
  :TRY_AGAIN

  while ($BOTTOM <= $TOP)

    setvar $FOCUS $QUE[$BOTTOM]
    getsectorparameter $FOCUS "FIGSEC" $ISFIGGED
    getsectorparameter $FOCUS "BUSTED" $ISBUSTED

    getdistance $FUEL_DIST1 $FOCUS $map~stardock
    if ($FUEL_DIST1 <= 0)
      goto :QUEUEFUELADJACENTS
    end
    setvar $CANDIDATEFUELNEEDED (($FUEL_DIST1 + $DIST2) * 3)
    subtract $CANDIDATEFUELNEEDED $player~ore_holds
    if ($CANDIDATEFUELNEEDED < 1)
      setvar $CANDIDATEFUELNEEDED 1
    end

    if ((PORT.EXISTS[$FOCUS] = TRUE) and ((PORT.BUYFUEL[$FOCUS] <> TRUE) and (($ISBUSTED <> TRUE) and (PORT.BUILDTIME[$FOCUS] <= 0))))
      gosub :CHECKFUELCANDIDATE
      if (($FUELPORTVALID = TRUE) or ($FUELPORTUPGRADEABLE = TRUE))
        if ($player~current_sector <> $FOCUS)
          setvar $MOWINTOSECTOR $FOCUS
          gosub :MOWINTOSECTOR
          gosub :~player~quikstats
          if ($player~current_sector <> $FOCUS)
            goto :QUEUEFUELADJACENTS
          end
          gosub :VERIFYCURRENTPORTREADY
          if ($CURRENTPORTREADY <> TRUE)
            setvar $FUELPORTVALID FALSE
            setvar $FUELPORTUPGRADEABLE FALSE
            goto :QUEUEFUELADJACENTS
          end
        end
        if ($FUELPORTVALID <> TRUE)
          gosub :UPGRADEFUELCANDIDATE
          gosub :CHECKFUELCANDIDATE
        end
      end
      if ($FUELPORTVALID = TRUE)
        if (PORT.BUYORG[$FOCUS] and ($player~organic_holds > 0)) or (PORT.BUYEQUIP[$FOCUS] and ($player~equipment_holds > 0))
          send "p t * * * * * * "
        else
          if (($player~ore_holds > 0) or ($player~organic_holds > 0) or ($player~equipment_holds > 0))
            send "j y "
          end
          send "p t * * 0 * 0 * "
        end
        return
      end
    end
    :QUEUEFUELADJACENTS


    setvar $A 1
    while (SECTOR.WARPS[$FOCUS][$A] > 0)
      setvar $ADJACENT SECTOR.WARPS[$FOCUS][$A]

      if ($CHECKED[$ADJACENT] = 0)

        setvar $CHECKED[$ADJACENT] 1
        add $TOP 1
        setvar $QUE[$TOP] $ADJACENT
      end
      add $A 1
    end

    add $BOTTOM 1
  end
  setvar $switchboard~message "Can't find a route to fuel.  Halting*"
  gosub :~switchboard~switchboard
  halt
  :CHECKFUELCANDIDATE





  gosub :~wsstsafety~clear
  setvar $FUELPORTVALID FALSE
  setvar $FUELPORTUPGRADEABLE FALSE
  setvar $FUELPORTAMOUNT 0
  setvar $FUELPORTPERCENT 0
  if ($BUILDINGPORT[$FOCUS] = TRUE)
    return
  end
  if ($player~current_sector = $FOCUS)
    gosub :VERIFYCURRENTPORTREADY
    if ($CURRENTPORTREADY <> TRUE)
      return
    end
  end
  send "c r"
  waiton "What sector is the port in?"
  settextlinetrigger WSSTFUELPORTLINE :WSSTFUELPORTLINE "Fuel Ore"
  settextlinetrigger WSSTNOFUELPORT1 :WSSTNOFUELPORT "I have no information about a port in that sector."
  settextlinetrigger WSSTNOFUELPORT2 :WSSTNOFUELPORT "You have never visted sector"
  settexttrigger WSSTFUELPORTDONE :WSSTFUELPORTDONE "Command [TL="
  send $FOCUS&"*q"
  pause
  :WSSTFUELPORTLINE

  getword CURRENTLINE $FUELPORTSTATUS 3
  getword CURRENTLINE $FUELPORTAMOUNT 4
  getword CURRENTLINE $FUELPORTPERCENT 5
  striptext $FUELPORTAMOUNT ","
  striptext $FUELPORTPERCENT "%"
  if (($FUELPORTSTATUS = "Selling") and ($FUELPORTAMOUNT >= $CANDIDATEFUELNEEDED))
    setvar $FUELPORTVALID TRUE
  end
  if (($FUELPORTSTATUS = "Selling") and (($FUELPORTAMOUNT < $CANDIDATEFUELNEEDED) and ($FUELPORTPERCENT < 100)))
    setvar $FUELPORTUPGRADEABLE TRUE
  end
  pause
  :WSSTNOFUELPORT

  setvar $FUELPORTVALID FALSE
  pause
  :WSSTFUELPORTDONE

  gosub :~wsstsafety~clear
  return
  :UPGRADEFUELCANDIDATE



  gosub :~wsstsafety~clear
  setvar $FUELUPGRADEFAILED TRUE
  setstrigger WSSTFUELUPGRADECHOICE :WSSTFUELUPGRADECHOICE "Choice ?"
  settextlinetrigger WSSTFUELUPGRADEFAIL1 :WSSTFUELUPGRADEFAILED "There aren't that many"
  settextlinetrigger WSSTFUELUPGRADEFAIL2 :WSSTFUELUPGRADEFAILED "You don't have enough credits"
  setstrigger WSSTFUELUPGRADEFAIL3 :WSSTFUELUPGRADENOPORT "Do you want to initiate construction"
  setslinetrigger WSSTFUELUPGRADEBUILD :WSSTFUELUPGRADEBUILD "This port is under construction."
  setstrigger WSSTFUELUPGRADEDONE :WSSTFUELUPGRADEDONE "Command [TL="
  send "o"
  pause
  :WSSTFUELUPGRADECHOICE

  killtrigger WSSTFUELUPGRADECHOICE
  settexttrigger WSSTFUELUPGRADEAMOUNT :WSSTFUELUPGRADEAMOUNT ", 0 to quit)"
  send "1"
  pause
  :WSSTFUELUPGRADEAMOUNT

  getwordpos CURRENTLINE $FUELUPGRADEPROMPT "How many units do you want to invest?"
  if ($FUELUPGRADEPROMPT <> 1)
    settexttrigger WSSTFUELUPGRADEAMOUNT :WSSTFUELUPGRADEAMOUNT ", 0 to quit)"
    pause
  end
  gettext CURRENTLINE $FUELUPGRADEMAX "(" " max"
  striptext $FUELUPGRADEMAX ","
  isnumber $FUELUPGRADEISNUMBER $FUELUPGRADEMAX
  setvar $FUELUPGRADEAMOUNT 0
  if ($FUELUPGRADEISNUMBER = TRUE)
    if ($FUELUPGRADEMAX > 0)
      setvar $FUELUPGRADEAMOUNT 100
      if ($FUELUPGRADEAMOUNT > $FUELUPGRADEMAX)
        setvar $FUELUPGRADEAMOUNT $FUELUPGRADEMAX
      end
      setvar $FUELUPGRADEFAILED FALSE
    end
  end
  setstrigger WSSTFUELUPGRADEEXIT :WSSTFUELUPGRADEEXIT "Choice ?"
  send $FUELUPGRADEAMOUNT&"*"
  pause
  :WSSTFUELUPGRADEEXIT

  killtrigger WSSTFUELUPGRADEEXIT
  send "q"
  pause
  :WSSTFUELUPGRADENOPORT

  setvar $FUELUPGRADEFAILED TRUE
  send "n"
  pause
  :WSSTFUELUPGRADEBUILD

  setvar $BUILDINGPORT[$player~current_sector] TRUE
  setvar $FUELPORTVALID FALSE
  setvar $FUELPORTUPGRADEABLE FALSE
  goto :WSSTFUELUPGRADEFAILED
  :WSSTFUELUPGRADEFAILED

  setvar $FUELUPGRADEFAILED TRUE
  pause
  :WSSTFUELUPGRADEDONE

  gosub :~wsstsafety~clear
  return
  :FINDJUMPSECTOR



  setvar $I 1
  setvar $RED_ADJ 0
  setvar $JUMP_START $player~current_sector
  send "qq*"
  while (SECTOR.WARPSIN[$map~stardock][$I] > 0)
    setvar $RED_ADJ SECTOR.WARPSIN[$map~stardock][$I]
    setvar $CHECKSECTOR $RED_ADJ
    gosub :VERIFYSECTORADJDOCK
    if ($SECTORADJDOCK = FALSE)
      goto :TRYINGNEXTADJ
    end
    getsectorparameter $RED_ADJ "FIGSEC" $REDADJFIGGED
    if ($REDADJFIGGED <> TRUE)
      goto :TRYINGNEXTADJ
    end
    send "m "&$RED_ADJ&"*"
    settexttrigger TWARPENGAGE :TWARPENGAGE "Do you want to engage the TransWarp drive? "
    settexttrigger TWARPBLIND :TWARPBLIND "Do you want to make this jump blind? "
    settexttrigger TWARPLOCKED :TWARPLOCKED "All Systems Ready, shall we engage? "
    settextlinetrigger TWARPVOIDED :TWARPVOIDED "Danger Warning Overridden"
    settextlinetrigger TWARPMOVED :TWARPMOVED "Sector  : "&$RED_ADJ&" "
    settexttrigger TWARPALREADY :TWARPALREADY "You are already in that sector!"
    settextlinetrigger TWARPNAVPOINT :TWARPNAVPOINT "<Set NavPoint>"
    settextlinetrigger TWARPEMPTY :TWARPEMPTY "You do not have enough Fuel Ore to make the jump"
    pause
    :TWARPENGAGE

    killtrigger TWARPENGAGE
    send "y"
    pause
    :TWARPMOVED

    gosub :~wsstsafety~clear
    send " z* "
    setvar $player~current_sector $RED_ADJ
    return
    :TWARPALREADY

    gosub :~wsstsafety~clear
    setvar $player~current_sector $RED_ADJ
    return
    :TWARPNAVPOINT

    gosub :~wsstsafety~clear
    send "q*"
    waitfor "Command [TL="
    goto :TRYINGNEXTADJ
    :TWARPVOIDED

    gosub :~wsstsafety~clear
    send "nn"
    waitfor "Command [TL="
    goto :TRYINGNEXTADJ
    :TWARPLOCKED

    gosub :~wsstsafety~clear
    send "n"
    waitfor "Command [TL="
    goto :SECTORLOCKED
    :TWARPBLIND

    gosub :~wsstsafety~clear
    send "n"
    setsectorparameter $RED_ADJ "FIGSEC" FALSE
    waitfor "Command [TL="
    goto :TRYINGNEXTADJ
    :TWARPEMPTY

    gosub :~wsstsafety~clear
    waitfor "Command [TL="
    :TRYINGNEXTADJ

    add $I 1
  end
  :NOADJSFOUND

  setvar $RED_ADJ 0
  return
  :SECTORLOCKED

  return
  :CHOOSENEARBYCLASS0REFURB

  setvar $NEARCLASS0PORT 0
  setvar $NEARCLASS0DIST 100000
  setvar $CLASS0CANDIDATE 0
  setvar $CLASS0CANDIDATE $map~rylos
  gosub :CONSIDERNEARBYCLASS0
  setvar $CLASS0CANDIDATE $map~alpha_centauri
  gosub :CONSIDERNEARBYCLASS0
  setvar $CLASS0CANDIDATE 1
  gosub :CONSIDERNEARBYCLASS0
  return
  :CONSIDERNEARBYCLASS0

  if ($CLASS0CANDIDATE <= 0)
    return
  end
  getdistance $CLASS0DIST $player~current_sector $CLASS0CANDIDATE
  if (($CLASS0DIST > 0) and (($CLASS0DIST <= 3) and ($CLASS0DIST < $NEARCLASS0DIST)))
    setvar $NEARCLASS0PORT $CLASS0CANDIDATE
    setvar $NEARCLASS0DIST $CLASS0DIST
  end
  return
  :CHOOSECLASS0FIGFALLBACK

  setvar $CLASS0FALLBACKPORT 0
  setvar $CLASS0FALLBACKDIST 100000
  setvar $CLASS0CANDIDATE 0
  setvar $CLASS0CANDIDATE $map~rylos
  gosub :CONSIDERCLASS0FIGFALLBACK
  setvar $CLASS0CANDIDATE $map~alpha_centauri
  gosub :CONSIDERCLASS0FIGFALLBACK
  setvar $CLASS0CANDIDATE 1
  gosub :CONSIDERCLASS0FIGFALLBACK
  return
  :CONSIDERCLASS0FIGFALLBACK

  if ($CLASS0CANDIDATE <= 0)
    return
  end
  setvar $CLASS0HASFIGADJ FALSE
  setvar $CLASS0ADJIDX 1
  while (SECTOR.WARPSIN[$CLASS0CANDIDATE][$CLASS0ADJIDX] > 0)
    setvar $CLASS0ADJ SECTOR.WARPSIN[$CLASS0CANDIDATE][$CLASS0ADJIDX]
    getsectorparameter $CLASS0ADJ "FIGSEC" $CLASS0ISFIGGED
    if ($CLASS0ISFIGGED)
      setvar $CLASS0HASFIGADJ TRUE
    end
    add $CLASS0ADJIDX 1
  end
  if ($CLASS0HASFIGADJ)
    getdistance $CLASS0DIST $player~current_sector $CLASS0CANDIDATE
    if (($CLASS0DIST > 0) and ($CLASS0DIST < $CLASS0FALLBACKDIST))
      setvar $CLASS0FALLBACKPORT $CLASS0CANDIDATE
      setvar $CLASS0FALLBACKDIST $CLASS0DIST
    end
  end
  return
  :VERIFYSECTORADJDOCK

  setvar $SECTORADJDOCK FALSE
  if (($CHECKSECTOR <= 0) or ($map~stardock <= 0))
    return
  end
  setvar $CHECKWARPIDX 1
  while (SECTOR.WARPS[$CHECKSECTOR][$CHECKWARPIDX] > 0)
    if (SECTOR.WARPS[$CHECKSECTOR][$CHECKWARPIDX] = $map~stardock)
      setvar $SECTORADJDOCK TRUE
    end
    add $CHECKWARPIDX 1
  end
  return
  :TURNSREQUIRED

  send "i"
  settextlinetrigger TURNSREQUIRED_TPW :TURNSREQUIRED_TPW "Turns to Warp  : "
  pause
  :TURNSREQUIRED_TPW

  gosub :~wsstsafety~clear
  getword CURRENTLINE $TURNSREQUIRED_TPW 5

  if ($RED_ADJ > 0)

    setvar $TURNSREQUIRED_TEMP ($TURNSREQUIRED_TPW * 3)
    if ($_TOW > 0)

      add $TURNSREQUIRED_TEMP_TEMP 2


      add $TURNSREQUIRED_TEMP 3
    else
      add $TURNSREQUIRED_TEMP 1
    end
  else
    setvar $TURNSREQUIRED_TEMP ($TURNSREQUIRED_TPW * 2)

    add $TURNSREQUIRED_TEMP 1
  end

  setvar $TURNSREQUIRED $TURNSREQUIRED_TEMP
  return
  :DOTWARP









  setvar $MSG ""
  if ($WARPTO > 0)
    send "q q * * mz"&$WARPTO "*"
    settexttrigger THERE :ADJ_WARP "You are already in that sector!"
    settextlinetrigger ADJ_WARP :ADJ_WARP "Sector  : "&$WARPTO&" "
    settexttrigger LOCKING :LOCKING "Do you want to engage the TransWarp drive?"
    settexttrigger IGD :TWARPIGD "An Interdictor Generator in this sector holds you fast!"
    settexttrigger NOTURNS :TWARPPHOTONED "Your ship was hit by a Photon and has been disabled"
    settexttrigger NOROUTE :TWARPNOROUTE "Do you really want to warp there? (Y/N)"
    pause
    :ADJ_WARP

    gosub :~wsstsafety~clear
    send "z*"
    waitfor "Command [TL="
    if ((CURRENTALIGNMENT < 1000) and ($WARPTO <> $map~stardock))
      send "m "&$map~stardock&"*"
      waitfor "Command [TL="
    end
    send "p s g y g q"
    setvar $TWARP_REFURB_SUCCESS TRUE
    goto :TWARPDONE
    :LOCKING

    gosub :~wsstsafety~clear
    send "y"
    settextlinetrigger TWARP_LOCK :TWARP_LOCK "TransWarp Locked"
    settextlinetrigger NO_TWRP_LOCK :NO_TWARP_LOCK "No locating beam found"
    settextlinetrigger TWARP_ADJ :TWARP_ADJ "<Set NavPoint>"
    settextlinetrigger NO_FUEL :TWARPNOFUEL "You do not have enough Fuel Ore"
    pause
    :TWARPNOFUEL

    gosub :~wsstsafety~clear
    setvar $MSG "Not enough fuel for T-warp."
    goto :TWARPDONE
    :TWARP_ADJ

    gosub :~wsstsafety~clear
    send " q * "
    setvar $MSG "Twarp target opened navpoint instead of locking."
    goto :TWARPDONE
    :TWARPNOROUTE

    gosub :~wsstsafety~clear
    send "n* z* "
    setvar $MSG "No route available!"
    goto :TWARPDONE
    :NO_TWARP_LOCK

    gosub :~wsstsafety~clear
    send "n*zn"
    setsectorparameter $WARPTO "FIGSEC" FALSE
    setvar $MSG "no twarp lock"
    goto :TWARPDONE
    :TWARPIGD

    gosub :~wsstsafety~clear
    setvar $MSG "My ship is being held by Interdictor!"
    goto :TWARPDONE
    :TWARPPHOTONED

    gosub :~wsstsafety~clear
    setvar $MSG "I have been photoned and can not T-warp!"
    goto :TWARPDONE
    :TWARP_LOCK

    gosub :~wsstsafety~clear
    if (CURRENTALIGNMENT >= 1000)
      setvar $STR "y * * p s g y g q "
      send $STR
    else
      setvar $STR "y  *  *  m "&$map~stardock&" *  *  p s g y g q "
      send $STR
    end
    setvar $TWARP_REFURB_SUCCESS TRUE
    :TWARPDONE

    if ($MSG <> "")
      setvar $switchboard~message "Twarp Error - "&$MSG&"*"
      gosub :~switchboard~switchboard
      send "*"
    end
  end
  return


# WSST planet helpers
:planet~countplanets













gosub :~wsstsafety~clear
setvar $planet~planetcount 0

gosub :~player~msgs_off
send "lq*"
waiton "Registry"
settextlinetrigger planet~PLANETGRABBER :~planet~PLANETLINE "   <"
settextlinetrigger planet~BEDONE :~planet~COUNTDONE "Land on which planet "
pause
:planet~planetline

gosub :~wsstsafety~clear
getwordpos CURRENTLINE $planet~pos "<<<< SHIELDED"
if ($planet~pos > 0)
  goto :~planet~COUNTDONE
end
setvar $planet~line CURRENTLINE
replacetext $planet~line "<" " "
replacetext $planet~line ">" " "
striptext $planet~line ","
add $planet~planetcount 1
getword $planet~line $planet~planets[$planet~planetcount] 1
getwordpos $planet~line $planet~pos "Level"
if ($planet~pos > 0)
  cuttext $planet~line $planet~tmp_line $planet~pos 999
  setarray $planet~planets[$planet~planetcount] 6
  getword $planet~tmp_line $planet~planets[$planet~planetcount][1] 2
  getword $planet~tmp_line $planet~tmp 3
  striptext $planet~tmp "%"
  setvar $planet~planets[$planet~planetcount][2] $planet~tmp
  getword $planet~tmp_line $planet~tmpqcan 5
  striptext $planet~tmpqcan "%"
  setvar $planet~planets[$planet~planetcount][4] $planet~tmpqcan
  getword $planet~tmp_line $planet~tmpclass 6
  setvar $planet~planets[$planet~planetcount][5] $planet~tmpclass
  getword $planet~tmp_line $planet~tmpfig 4
  getlength $planet~tmpfig $planet~len
  cuttext $planet~tmpfig $planet~multiplier $planet~len 999
  if ($planet~multiplier <> "")
    cuttext $planet~tmpfig $planet~tmpfig2 0 ($planet~len - 1)
    if ($planet~multiplier = "M")
      setvar $planet~planets[$planet~planetcount][3] ($planet~tmpfig2 * 1000000)
    elseif ($planet~multiplier = "T")
      setvar $planet~planets[$planet~planetcount][3] ($planet~tmpfig2 * 1000)
    end
  end
end
settextlinetrigger planet~OWNEDBY :~planet~OWNEDBY "Owned by: "
settextlinetrigger planet~PLANETGRABBER :~planet~PLANETLINE "   <"
settextlinetrigger planet~GETEND :~planet~COUNTDONE "Land on which planet "
pause
:planet~ownedby

gosub :~wsstsafety~clear
setvar $planet~line CURRENTLINE
gettext $planet~line $planet~owner "Owned by: " ""
getwordpos $planet~owner $planet~pos "["
if ($planet~pos > 0)
  cuttext $planet~owner $planet~corp $planet~pos 999
  striptext $planet~corp "["
  striptext $planet~corp "]"
  setvar $planet~planets[$planet~planetcount][6] "Corp "&$planet~corp
else
  setvar $planet~planets[$planet~planetcount][6] $planet~owner
end
settextlinetrigger planet~PLANETGRABBER :~planet~PLANETLINE "   <"
settextlinetrigger planet~GETEND :~planet~COUNTDONE "Land on which planet "
pause
:planet~countdone

gosub :~wsstsafety~clear
gosub :~player~msgs_on
return
:planet~getplanets




















setvar $planet~listcomplete FALSE
gosub :~player~currentprompt
if ($player~current_prompt <> "Command")
  return
end
setarray $planet~planetlist SECTORS 13
setvar $planet~planetlistcount 0
setvar $planet~pers ($player~corp <= 0)
setvar $planet~listcommand "tl"
if ($planet~pers)
  setvar $planet~listcommand "cy"
end
setdelaytrigger planet~OWNEDTIMEOUT :~planet~ownedtimeout 90000
:planet~buildplanetlist
if ($planet~pers)
  settextlinetrigger planet~OWNEDHEADER :~planet~ownedheader "Personal Planet Scan"
else
  settextlinetrigger planet~OWNEDHEADER :~planet~ownedheader "Corporate Planet Scan"
end
settextlinetrigger planet~ENDTL2 :~planet~ENDTL "No Planets claimed"
send $planet~listcommand
pause
:planet~ownedheader
settextlinetrigger planet~ENDTL :~planet~ENDTL "======   ============"
:planet~nextownedplanet
settextlinetrigger planet~GOTPLANET :~planet~GOTPLANET "Class "
pause
:planet~gotplanet

setvar $planet~line CURRENTLINE
getword $planet~line $planet~sector 1
getword $planet~line $planet~pnum 2
cuttext $planet~pnum $planet~pnum_first_char 1 1
if ($planet~pnum_first_char <> "#")
  getword $planet~line $planet~pnum 3
end
cuttext $planet~pnum $planet~pnum_first_char 1 1
if ($planet~pnum_first_char <> "#")
  goto :~planet~nextownedplanet
end
striptext $planet~pnum "#"
isnumber $planet~validsector $planet~sector
isnumber $planet~validid $planet~pnum
if (($planet~validsector <> TRUE) or ($planet~validid <> TRUE))
  goto :~planet~nextownedplanet
end
if (($planet~sector < 1) or ($planet~sector > SECTORS) or ($planet~pnum < 1))
  goto :~planet~nextownedplanet
end
if ($planet~planetlistcount >= SECTORS)
  goto :~planet~ownedtimeout
end
getwordpos $planet~line $planet~pos "Class "
cuttext $planet~line $planet~tmpclass $planet~pos 999
getwordpos $planet~tmpclass $planet~pos2 "   "
cuttext $planet~tmpclass $planet~class 1 ($planet~pos2 - 1)
getwordpos $planet~tmpclass $planet~pos "Level "
if ($planet~pos > 0)
  cuttext $planet~tmpclass $planet~lvl $planet~pos 999
  getword $planet~lvl $planet~level 2
else
  setvar $planet~level 0
end
add $planet~planetlistcount 1
setvar $planet~planetlist[$planet~planetlistcount] $planet~pnum
setvar $planet~planetlist[$planet~planetlistcount][1] $planet~sector
setvar $planet~planetlist[$planet~planetlistcount][2] $planet~class
setvar $planet~planetlist[$planet~planetlistcount][3] $planet~level
settextlinetrigger planet~GOTPLANET2 :~planet~GOTPLANET2 "  "
pause
:planet~gotplanet2
setvar $planet~line CURRENTLINE

getword $planet~line $planet~population_token 2
cuttext $planet~population_token $planet~population_start 1 1
if ($planet~population_start <> "(")
  settextlinetrigger planet~GOTPLANET2 :~planet~GOTPLANET2 "  "
  pause
end
getword $planet~line $planet~num 1
striptext $planet~num ","
gosub :~planet~CONVERTNUM
isnumber $planet~validshields $planet~num
if ($planet~validshields)
  setvar $planet~planetlist[$planet~planetlistcount][4] $planet~num
end

getword $planet~line $planet~num 3
gosub :~planet~CONVERTNUM
setvar $planet~planetlist[$planet~planetlistcount][5] $planet~num

getword $planet~line $planet~num 4
gosub :~planet~CONVERTNUM
setvar $planet~planetlist[$planet~planetlistcount][6] $planet~num

getword $planet~line $planet~num 5
gosub :~planet~CONVERTNUM
setvar $planet~planetlist[$planet~planetlistcount][7] $planet~num

getword $planet~line $planet~num 6
gosub :~planet~CONVERTNUM
setvar $planet~planetlist[$planet~planetlistcount][8] $planet~num

getword $planet~line $planet~num 7
gosub :~planet~CONVERTNUM
setvar $planet~planetlist[$planet~planetlistcount][9] $planet~num

getword $planet~line $planet~num 8
gosub :~planet~CONVERTNUM
setvar $planet~planetlist[$planet~planetlistcount][10] $planet~num

getword $planet~line $planet~num 9
gosub :~planet~CONVERTNUM
setvar $planet~planetlist[$planet~planetlistcount][11] $planet~num

getword $planet~line $planet~num 10
gosub :~planet~CONVERTNUM
setvar $planet~planetlist[$planet~planetlistcount][12] $planet~num
if ($planet~pers = TRUE)
  setvar $planet~planetlist[$planet~planetlistcount][13] "pers"
else
  setvar $planet~planetlist[$planet~planetlistcount][13] "corp"
end
goto :~planet~nextownedplanet
:planet~endtl
killtrigger planet~OWNEDHEADER
killtrigger planet~GOTPLANET
killtrigger planet~GOTPLANET2
killtrigger planet~ENDTL
killtrigger planet~ENDTL2
if ($planet~pers = FALSE)
  setvar $planet~pers TRUE
  setvar $planet~listcommand "qcy"
  goto :~planet~BUILDPLANETLIST
end
settexttrigger planet~OWNEDCOMMAND :~planet~ownedcommand "Command [TL="
send "q "
pause
:planet~ownedcommand
getword CURRENTLINE $planet~promptword 1
if ($planet~promptword <> "Command")
  settexttrigger planet~OWNEDCOMMAND :~planet~ownedcommand "Command [TL="
  pause
end
killtrigger planet~OWNEDTIMEOUT
setvar $planet~listcomplete TRUE
return
:planet~ownedtimeout
setvar $wsstsafety~stopreason "WSST stopped: owned-planet scan did not complete. Check the current prompt before restarting."
goto :~wsstsafety~stoplocal

:planet~convertnum

if ($planet~num = 0)
  return
end
if ($planet~num = "---")
  setvar $planet~num 0
  return
end
getlength $planet~num $planet~len
cuttext $planet~num $planet~multiplier $planet~len $planet~len
if ($planet~multiplier = "M")
  cuttext $planet~num $planet~num2 1 ($planet~len - 1)
  setvar $planet~num ($planet~num2 * 1000000)
elseif ($planet~multiplier = "T")
  cuttext $planet~num $planet~num2 1 ($planet~len - 1)
  setvar $planet~num ($planet~num2 * 1000)
end
return
:planet~planetcheck



setvar $planet~planetcheck_i 1
setvar $planet~planetcheck_ignorecount 0
:planet~planetcheck_loadignore

getword $planet~planetcheck_ignorelist $planet~planetcheck_ignore[$planet~planetcheck_i] $planet~planetcheck_i
if ($planet~planetcheck_ignore[$planet~planetcheck_i] <> 0)
  add $planet~planetcheck_i 1
  add $planet~planetcheck_ignorecount 1
  goto :~planet~PLANETCHECK_LOADIGNORE
end

setvar $planet~planetcheck_ignorelist ""
setvar $planet~planetcheck_found 0
send "l"

settextlinetrigger planet~PLANETCHECK_NOPLANET :~planet~PLANETCHECK_NOPLANET "There isn't a planet in this sector."
settextlinetrigger planet~PLANETCHECK_MULTIPLEPLANETS :~planet~PLANETCHECK_MULTIPLEPLANETS "Registry# and Planet Name"
settextlinetrigger planet~PLANETCHECK_SINGLEPLANET :~planet~PLANETCHECK_SINGLEPLANET "Landing sequence engaged..."
pause
:planet~planetcheck_noplanet

killtrigger planet~PLANETCHECK_MULTIPLEPLANETS
killtrigger planet~PLANETCHECK_SINGLEPLANET
return
:planet~planetcheck_multipleplanets

killtrigger planet~PLANETCHECK_SINGLEPLANET
killtrigger planet~PLANETCHECK_NOPLANET
setvar $planet~planetcheck_lastid 0
:planet~planetcheck_nextplanet

settexttrigger planet~PLANETCHECK_PLANETSCHECKED :~planet~PLANETCHECK_PLANETSCHECKED "Land on which planet <Q to abort>"
settextlinetrigger planet~PLANETCHECK_GETID :~planet~PLANETCHECK_GETID "<"
pause
:planet~planetcheck_getid

getword CURRENTLINE $planet~planetcheck_word 1
if ($planet~planetcheck_word = "Owned")
  settextlinetrigger planet~PLANETCHECK_GETID :~planet~PLANETCHECK_GETID "<"
  pause
end

killtrigger planet~PLANETCHECK_PLANETSCHECKED
setvar $planet~planetcheck_line CURRENTLINE
striptext $planet~planetcheck_line "<"
striptext $planet~planetcheck_line ">"
getword $planet~planetcheck_line $planet~planetcheck_id 1
if ($planet~planetcheck_id = "Land")
  goto :~planet~PLANETCHECK_PLANETSCHECKED
end

gosub :~planet~PLANETCHECK_SUB_CHECKIGNORE

if (($planet~planetcheck_id > $planet~planetcheck_lastid) and ($planet~planetcheck_ignore = 0))
  send $planet~planetcheck_id "*"
  setvar $planet~planetcheck_lastid $planet~planetcheck_id
  gosub :~planet~PLANETCHECK_SUB_CHECK

  if ($planet~planetcheck_found <> 0)
    return
  end

  send "ql"
  waitfor "Registry# and Planet Name"
end
goto :~planet~PLANETCHECK_NEXTPLANET
:planet~planetcheck_planetschecked

killtrigger planet~PLANETCHECK_GETID
send "q*"
return
:planet~planetcheck_singleplanet

killtrigger planet~PLANETCHECK_MULTIPLEPLANETS
killtrigger planet~PLANETCHECK_NOPLANET
gosub :~planet~PLANETCHECK_SUB_CHECK
if ($planet~planetcheck_found = 0)
  send "q"
end
return
:planet~planetcheck_sub_check

settextlinetrigger planet~PLANETCHECK_CHECK_GETPLANET :~planet~PLANETCHECK_CHECK_GETPLANET "Planet #"
pause
:planet~planetcheck_check_getplanet

getword CURRENTLINE $planet~planetcheck_check_planet 2
striptext $planet~planetcheck_check_planet "#"

setvar $planet~planetcheck_id $planet~planetcheck_check_planet
gosub :~planet~PLANETCHECK_SUB_CHECKIGNORE

if ($planet~planetcheck_ignore = 0)
  gosub $planet~planetchecksub

  if ($planet~planetcheck_found = 1)
    setvar $planet~planetcheck_found $planet~planetcheck_check_planet
  end
end

return
:planet~planetcheck_sub_checkignore

setvar $planet~planetcheck_j 1
setvar $planet~planetcheck_ignore 0
:planet~planetcheck_checkignore_loop

if ($planet~planetcheck_j <= $planet~planetcheck_ignorecount)
  if ($planet~planetcheck_ignore[$planet~planetcheck_j] = $planet~planetcheck_id)
    setvar $planet~planetcheck_ignore 1
  else
    add $planet~planetcheck_j 1
    goto :~planet~PLANETCHECK_CHECKIGNORE_LOOP
  end
end

return
:planet~updateplanetprods



setvar $planet~prods_line $planet~planetfuel&" "&$planet~planetorg&" "&$planet~planetequip&" "&$planet~planet_class&"*"
loadvar $planet~planet_prods_file
fileexists $planet~exists $planet~planet_prods_file
if ($planet~exists)
  if ($planet~skip_prods_read = 0)
    readtoarray $planet~planet_prods_file $planet~prods_file_array
    setvar $planet~skip_prods_read 0
  end
  setvar $planet~prods_count $planet~prods_file_array
  setvar $planet~foundit 0
  setvar $planet~i 1
  while ($planet~i <= $planet~prods_count)
    setvar $planet~planetinf $planet~prods_file_array[$planet~i]
    getwordpos $planet~planetinf $planet~pos "Class "
    if ($planet~pos > 0)
      cuttext $planet~planetinf $planet~class $planet~pos 999
      if ($planet~class = $planet~planet_class)
        if ($planet~planetinf = $planet~prods_line)
          return
        end
        setvar $planet~prods_file_array[$planet~i] $planet~prods_line
        setvar $planet~foundit 1
      end
    end

    add $planet~i 1
  end
end
if (($planet~exists = FALSE) or ($planet~foundit = 0))
  write $planet~planet_prods_file $planet~prods_line
else
  delete $planet~planet_prods_file
  setvar $planet~i 1
  while ($planet~i <= $planet~prods_count)
    write $planet~planet_prods_file $planet~prods_file_array[$planet~i]
    add $planet~i 1
  end
end
return
:planet~updateplanetcolos



if (($planet~fuelcolos = 0) and (($planet~orgcolos = 0) and ($planet~equcolos = 0)))
  return
end
setvar $planet~planet_colos_line $planet~fuelcolos&" "&$planet~orgcolos&" "&$planet~equcolos&" "&$planet~planet_class&"*"
loadvar $planet~planet_colos_file

setvar $planet~planet_colos_file $bot~folder&"/planetcolos.cfg"
savevar $planet~planet_colos_file
fileexists $planet~exists $planet~planet_colos_file
if ($planet~exists)
  if ($planet~skip_colos_read = 0)
    readtoarray $planet~planet_colos_file $planet~colos_file_array
    setvar $planet~skip_colos_read 0
  end
  setvar $planet~colos_count $planet~colos_file_array
  setvar $planet~foundit 0
  setvar $planet~changed 0
  setvar $planet~i 1
  while ($planet~i <= $planet~colos_count)
    setvar $planet~planetinf $planet~colos_file_array[$planet~i]
    getwordpos $planet~planetinf $planet~pos "Class "
    if ($planet~pos > 0)
      cuttext $planet~planetinf $planet~class $planet~pos 999
      if ($planet~class = $planet~planet_class)
        if ($planet~planetinf = $planet~planet_colos_line)
          return
        end
        setvar $planet~changed 1
        getword $planet~planetinf $planet~fuelcolos_tmp 1
        getword $planet~planetinf $planet~orgcolos_tmp 2
        getword $planet~planetinf $planet~equcolos_tmp 3
        if ($planet~fuelcolos > 0)
          setvar $planet~tmpline $planet~fuelcolos&" "
        else
          setvar $planet~tmpline $planet~fuelcolos_tmp&" "
        end
        if ($planet~orgcolos > 0)
          setvar $planet~tmpline $planet~tmpline&$planet~orgcolos&" "
        else
          setvar $planet~tmpline $planet~tmpline&$planet~orgcolos_tmp&" "
        end
        if ($planet~equcolos > 0)
          setvar $planet~tmpline $planet~tmpline&$planet~equcolos&" "
        else
          setvar $planet~tmpline $planet~tmpline&$planet~equcolos_tmp&" "
        end
        setvar $planet~tmpline $planet~tmpline&$planet~planet_class&"*"
        setvar $planet~colos_file_array[$planet~i] $planet~tmpline
        setvar $planet~foundit 1
      end
    end

    add $planet~i 1
  end
end
if (($planet~exists = FALSE) or ($planet~foundit = 0))
  write $planet~planet_colos_file $planet~planet_colos_line
elseif ($planet~changed = 1)
  delete $planet~planet_colos_file
  setvar $planet~i 1
  while ($planet~i <= $planet~colos_count)
    write $planet~planet_colos_file $planet~colos_file_array[$planet~i]
    add $planet~i 1
  end
end
return
:planet~getplanetinfo



setvar $planet~noheader 0
:planet~planetinfo

setvar $planet~planet 0
setvar $planet~current_sector 0
setvar $planet~planet_fuel 0
setvar $planet~planet_fuel_max 0
setvar $planet~planet_organics 0
setvar $planet~planet_organics_max 0
setvar $planet~planet_equipment 0
setvar $planet~planet_equipment_max 0
setvar $planet~planet_fighters 0
setvar $planet~planet_fighters_rate 0
setvar $planet~planet_fighters_prod 0
setvar $planet~planet_transport 0
setvar $planet~planet_fighters_max 0
setvar $planet~citadel 0
setvar $planet~citadel_credits 0
setvar $planet~atmosphere_cannon 0
setvar $planet~sector_cannon 0
setvar $planet~buildtime 0
setvar $planet~militaryreaction 0
setvar $planet~creator ""
setvar $planet~owner ""
setvar $planet~planet_class "undefined"
setvar $planet~planet_class_name "undefined"
setvar $planet~planet_name "undefined"
setvar $planet~under_construction FALSE
setvar $planet~maxed_level FALSE
setvar $planet~colo[1] 0
setvar $planet~colo[2] 0
setvar $planet~colo[3] 0
setvar $planet~rate[1] 0
setvar $planet~rate[2] 0
setvar $planet~rate[3] 0
setvar $planet~rate[4] 0
setvar $planet~prod[1] 0
setvar $planet~prod[2] 0
setvar $planet~prod[3] 0
setvar $planet~prod[4] 0
setvar $planet~amount[1] 0
setvar $planet~amount[2] 0
setvar $planet~amount[3] 0
setvar $planet~amount[4] 0
setvar $planet~max[1] 0
setvar $planet~max[2] 0
setvar $planet~max[3] 0
setvar $planet~max[4] 0

if ($planet~noheader = 0)
  send "*"
  killtrigger planet~PLANETINFO2
  settextlinetrigger planet~PLANETINFO2 :~planet~PLANETINFO2 "Planet #"
  pause
else
  setvar $planet~noheader 0
end

goto :~planet~PLANETINFOSTART
:planet~planetinfo2

setvar $planet~citadel 0
setvar $planet~sector_cannon 0
setvar $planet~atmosphere_cannon 0
setvar $planet~citadel_credits 0
getword CURRENTLINE $planet~planet 2
striptext $planet~planet "#"
isnumber $planet~tst $planet~planet
if ($planet~tst <> TRUE)
  killtrigger planet~PLANETINFO2
  settextlinetrigger planet~PLANETINFO2 :~planet~PLANETINFO2 "Planet #"
  pause
end
getword CURRENTLINE $player~current_sector 5
striptext $player~current_sector ":"
getwordpos CURRENTLINE $planet~pos ": "
cuttext CURRENTLINE $planet~planet_name ($planet~pos + 2) 999
savevar $planet~planet
savevar $player~current_sector
setsectorparameter $planet~planet "PSECTOR" $player~current_sector
:planet~planetinfostart

setvar $planet~current_sector $player~current_sector
settextlinetrigger planet~CLASS :~planet~GETCLASS "Class "
settextlinetrigger planet~CREATOR :~planet~CREATOR "Created by: "
settextlinetrigger planet~OWNER :~planet~OWNER "Claimed by: "
pause
:planet~getclass

setvar $planet~planet_class CURRENTLINE
getword $planet~planet_class $planet~code 2
striptext $planet~code ","
getlength $planet~code $planet~len
cuttext $planet~planet_class $planet~planet_class_name ($planet~len + 9) 999
setvar $planet~class_name $planet~planet_class_name
pause
:planet~creator

getword CURRENTLINE $planet~test 3
if ($planet~test = 0)
  setvar $planet~creator ""
else
  cuttext CURRENTLINE $planet~creator 13 999
end
pause
:planet~owner

getword CURRENTLINE $planet~owner 3
if ($planet~owner = 0)
  setvar $planet~owner ""
else
  cuttext CURRENTLINE $planet~owner 13 999
end

waitfor "2 Build 1   Product    Amount     Amount     Maximum"
gosub :~planet~KILLPLANETTRIGGERS
:planet~getplanetstuff

settextlinetrigger planet~FUELSTART :~planet~FUELSTART "Fuel Ore"
settextlinetrigger planet~ORGSTART :~planet~ORGSTART "Organics"
settextlinetrigger planet~EQUIPSTART :~planet~EQUIPSTART "Equipment"
settextlinetrigger planet~FIGSTART :~planet~FIGSTART "Fighters        N/A"
settextlinetrigger planet~TPORT :~planet~PLANETTPORT "-=-=-=-=-=- TransPort power ="
settextlinetrigger planet~SHIELDS :~planet~PLANETSHIELDS "Planetary Defense Shielding Power Level ="
settextlinetrigger planet~CITADELSTART :~planet~CITADELSTART "Planet has a level"
settextlinetrigger planet~CANNON :~planet~CANNONSTART ", AtmosLvl="
settexttrigger planet~MAXEDIG :~planet~MAXEDIG "Planetary Interdictor Generator ="
settexttrigger planet~UNDERCONST :~planet~UNDERCONST "under construction,"
settexttrigger planet~PLANETINFODONE :~planet~PLANETINFODONE "Planet command (?=help)"
pause
:planet~underconst

setvar $planet~under_construction TRUE
getwordpos CURRENTLINE $planet~pos " under construction, "
cuttext CURRENTLINE $planet~line $planet~pos 999
getword $planet~line $planet~buildtime 3
pause
:planet~maxedig

setvar $planet~maxed_level TRUE
pause
:planet~planettport

gettext CURRENTLINE $planet~planet_tpad "power =" "hops -"
striptext $planet~planet_tpad ","
striptext $planet~planet_tpad " "
isnumber $planet~tst $planet~planet_tpad
if ($planet~tst = 0)
  setvar $planet~planet_tpad 0
end
setvar $planet~planet_transport $planet~planet_tpad
pause
:planet~planetshields

getword CURRENTLINE $planet~planet_shields 8
striptext $planet~planet_shields ","
isnumber $planet~tst $planet~planet_shields
if ($planet~tst = 0)
  setvar $planet~planet_shields 0
end
pause
:planet~fuelstart

getword CURRENTLINE $planet~planet_fuel_colonists 3
getword CURRENTLINE $planet~planet_fuel_rate 4
getword CURRENTLINE $planet~planet_fuel_prod 5
getword CURRENTLINE $planet~planet_fuel 6
getword CURRENTLINE $player~ore_holds 7
getword CURRENTLINE $planet~planet_fuel_max 8
getword CURRENTLINE $planet~planetfuel 6
getword CURRENTLINE $planet~planetfuelmax 8
striptext $planet~planetfuel ","
striptext $planet~planetfuelmax ","
striptext $planet~planet_fuel ","
striptext $planet~planet_fuel_max ","
striptext $planet~planet_fuel_colonists ","
striptext $planet~planet_fuel_prod ","
striptext $planet~planet_fuel_rate ","
pause
:planet~orgstart

getword CURRENTLINE $planet~planet_organics_colonists 2
getword CURRENTLINE $planet~planet_organics_rate 3
getword CURRENTLINE $planet~planet_organics_prod 4
getword CURRENTLINE $planet~planet_organics 5
getword CURRENTLINE $player~organic_holds 6
getword CURRENTLINE $planet~planet_organics_max 7
getword CURRENTLINE $planet~planetorg 5
getword CURRENTLINE $planet~planetorgmax 7
striptext $planet~planetorg ","
striptext $planet~planetorgmax ","
striptext $planet~planet_organics ","
striptext $planet~planet_organics_max ","
striptext $planet~planet_organics_colonists ","
striptext $planet~planet_organics_prod ","
striptext $planet~planet_organics_rate ","
pause
:planet~equipstart

getword CURRENTLINE $planet~planet_equipment_colonists 2
getword CURRENTLINE $planet~planet_equipment_rate 3
getword CURRENTLINE $planet~planet_equipment_prod 4
getword CURRENTLINE $planet~planet_equipment 5
getword CURRENTLINE $player~equipment_holds 6
getword CURRENTLINE $planet~planet_equipment_max 7
getword CURRENTLINE $planet~planetequip 5
getword CURRENTLINE $planet~planetequipmax 7
striptext $planet~planetequip ","
striptext $planet~planetequipmax ","
striptext $planet~planet_equipment ","
striptext $planet~planet_equipment_max ","
striptext $planet~planet_equipment_colonists ","
striptext $planet~planet_equipment_prod ","
striptext $planet~planet_equipment_rate ","
pause
:planet~figstart

getword CURRENTLINE $planet~planet_fighters_rate 3
getword CURRENTLINE $planet~planet_fighters_prod 4
getword CURRENTLINE $planet~planet_fighters 5
getword CURRENTLINE $planet~planet_fighters_max 7
striptext $planet~planet_fighters_rate ","
striptext $planet~planet_fighters_prod ","
striptext $planet~planet_fighters ","
striptext $planet~planet_fighters_max ","
pause
:planet~citadelstart

getword CURRENTLINE $planet~citadel 5
getword CURRENTLINE $planet~citadel_credits 9
striptext $planet~citadel_credits ","
pause
:planet~cannonstart

getword CURRENTLINE $planet~militaryreaction 2
getword CURRENTLINE $planet~atmosphere_cannon 5
getword CURRENTLINE $planet~sector_cannon 6
striptext $planet~militaryreaction "reaction="
striptext $planet~militaryreaction "%"
striptext $planet~sector_cannon "SectLvl="
striptext $planet~sector_cannon "%"
striptext $planet~atmosphere_cannon "AtmosLvl="
striptext $planet~atmosphere_cannon "%"
striptext $planet~atmosphere_cannon ","
pause
:planet~planetinfodone

gosub :~planet~KILLPLANETTRIGGERS
setvar $planet~colo[1] $planet~planet_fuel_colonists
setvar $planet~colo[2] $planet~planet_organics_colonists
setvar $planet~colo[3] $planet~planet_equipment_colonists
setvar $planet~rate[1] $planet~planet_fuel_rate
setvar $planet~rate[2] $planet~planet_organics_rate
setvar $planet~rate[3] $planet~planet_equipment_rate
setvar $planet~rate[4] $planet~planet_fighters_rate
setvar $planet~prod[1] $planet~planet_fuel_prod
setvar $planet~prod[2] $planet~planet_organics_prod
setvar $planet~prod[3] $planet~planet_equipment_prod
setvar $planet~prod[4] $planet~planet_fighters_prod
setvar $planet~amount[1] $planet~planet_fuel
setvar $planet~amount[2] $planet~planet_organics
setvar $planet~amount[3] $planet~planet_equipment
setvar $planet~amount[4] $planet~planet_fighters
setvar $planet~max[1] $planet~planet_fuel_max
setvar $planet~max[2] $planet~planet_organics_max
setvar $planet~max[3] $planet~planet_equipment_max
setvar $planet~max[4] $planet~planet_fighters_max
setvar $planet~noheader 0
setvar $planet~currentbotplanet $planet~planet
savevar $planet~currentbotplanet
savevar $planet~planet_fighters
savevar $player~current_sector
savevar $planet~planet
savevar $planet~planet_fuel
savevar $planet~planet_fuel_max
savevar $planet~planet_organics
savevar $planet~planet_organics_max
savevar $planet~planet_equipment
savevar $planet~planet_equipment_max
savevar $planet~planet_fighters
savevar $planet~planet_shields
savevar $planet~planet_transport
savevar $planet~planet_fighters_max
savevar $planet~citadel
savevar $planet~citadel_credits
savevar $planet~atmosphere_cannon
savevar $planet~sector_cannon
savevar $planet~planet_class_name
savevar $planet~planet_name
savevar $planet~under_construction
savevar $planet~maxed_level
return
:planet~killplanettriggers



killtrigger planet~FUELSTART
killtrigger planet~ORGSTART
killtrigger planet~EQUIPSTART
killtrigger planet~FIGSTART
killtrigger planet~TPORT
killtrigger planet~SHIELDS
killtrigger planet~CITADELSTART
killtrigger planet~CANNON
killtrigger planet~CITEXISTS
killtrigger planet~MAXEDIG
killtrigger planet~UNDERCONST
killtrigger planet~PLANETINFODONE
return
:planet~getplanetnumber



send "*"
settextlinetrigger planet~PLANETINFO3 :~planet~GETJUSTTHENUMBER "Planet #"
pause
:planet~getjustthenumber

send "  "
getword CURRENTLINE $planet~planet 2
striptext $planet~planet "#"
getword CURRENTLINE $player~current_sector 5
striptext $player~current_sector ":"
savevar $planet~planet
savevar $player~current_sector
setsectorparameter $planet~planet "PSECTOR" $player~current_sector
return
:planet~getplanetstats



send "cn"
waiton "(2) Animation display"
getword CURRENTLINE $planet~ansi_onoff 5
if ($planet~ansi_onoff = "On")
  send "2qq"
else
  send "qq"
end
setarray $planet~alpha 20
delete $planet~planet_file
setvar $planet~alpha[1] "A"
setvar $planet~alpha[2] "B"
setvar $planet~alpha[3] "C"
setvar $planet~alpha[4] "D"
setvar $planet~alpha[5] "E"
setvar $planet~alpha[6] "F"
setvar $planet~alpha[7] "G"
setvar $planet~alpha[8] "H"
setvar $planet~alpha[9] "I"
setvar $planet~alpha[10] "J"
setvar $planet~alpha[11] "K"
setvar $planet~alpha[12] "L"
setvar $planet~alpha[13] "M"
setvar $planet~alpha[14] "N"
setvar $planet~alpha[15] "O"
setvar $planet~alpha[16] "P"
setvar $planet~alpha[17] "R"
setvar $planet~alphaloop 0
setvar $planet~totalplanets 0
setvar $planet~firstplanetname ""

setvar $planet~nextpage 1
send "CJ@?"
waiton "Average Interval Lag"
waiton "Which planet type are you interested in (?=List)"
:planet~shp_loop

settextlinetrigger planet~GRAB_PLANET :~planet~SHP_PLANETNAMES "> "
pause
:planet~shp_planetnames

if (CURRENTLINE = "")
  goto :~planet~SHP_LOOP
end
getword CURRENTLINE $planet~stopper 1
if ($planet~stopper = "<+>")
  send "+"
  waiton "(?=List) ?"
  setvar $planet~nextpage 1
  goto :~planet~SHP_LOOP
end
if ($planet~stopper = "<Q>")
  goto :~planet~SHP_GETPLANETSTATS
end
if ($planet~nextpage = 1)
  setvar $planet~planetname CURRENTLINE
  striptext $planet~planetname "<A> "
  if ($planet~planetname = $planet~firstplanetname)
    goto :~planet~SHP_GETPLANETSTATS
  end
  setvar $planet~nextpage 0
end
add $planet~totalplanets 1
if ($planet~totalplanets = 1)
  setvar $planet~firstplanetname CURRENTLINE
  striptext $planet~firstplanetname "<A> "
end
goto :~planet~SHP_LOOP
:planet~shp_getplanetstats
setvar $planet~planetstatloop 0
:planet~shp_planetstats

delete $planet~planet_file
while ($planet~planetstatloop < $planet~totalplanets)
  add $planet~planetstatloop 1
  add $planet~alphaloop 1
  if ($planet~alphaloop > 17)
    send "+"
    setvar $planet~alphaloop 1
  end
  send $planet~alpha[$planet~alphaloop]
  settextlinetrigger planet~SN :~planet~SN "Planet Category #"
  pause
  :planet~sn

  setvar $planet~line CURRENTLINE
  getwordpos $planet~line $planet~pos "Class"
  cuttext $planet~line $planet~planet_name $planet~pos 999

  setvar $planet~planet_fuel_colonists_max 0
  setvar $planet~planet_fuel_colonists_rate 0
  setvar $planet~planet_org_colonists_max 0
  setvar $planet~planet_org_colonists_rate 0
  setvar $planet~planet_equip_colonists_max 0
  setvar $planet~planet_equip_colonists_rate 0
  gosub :~planet~READPLANETTYPESTATS
  write $planet~planet_file $planet~planet_fuel_colonists_max&" "&$planet~planet_fuel_colonists_rate&" "&$planet~planet_org_colonists_max&" "&$planet~planet_org_colonists_rate&" "&$planet~planet_equip_colonists_max&" "&$planet~planet_equip_colonists_rate&" "&$planet~planet_name
end
send "qq"
return
:planet~readplanettypestats
:planet~readplanettypestats_wait



settextlinetrigger planet~PLANETSTAT_COLS :~planet~READPLANETTYPESTATS_COLS "Cols -"
settextlinetrigger planet~PLANETSTATS_ORE :~planet~READSTATSPROD "Fuel Ore"
settextlinetrigger planet~PLANETSTATS_ORG :~planet~READSTATSPROD "Organics"
settextlinetrigger planet~PLANETSTATS_EQU :~planet~READSTATSPROD "Equipment"
settexttrigger planet~PLANETSTAT_DONE :~planet~READPLANETTYPESTATS_DONE "Which planet type are you interested in (?=List)"
pause
:planet~readplanettypestats_cols

gosub :~wsstsafety~clear
setvar $planet~stat_line CURRENTLINE
setvar $planet~parsed_cols 0
gettext $planet~stat_line $planet~parsed_cols "Cols -" "/"
striptext $planet~parsed_cols " "
striptext $planet~parsed_cols ","
isnumber $planet~isnumber $planet~parsed_cols
if ($planet~isnumber <> TRUE)
  setvar $planet~parsed_cols 0
end

if ($planet~parsed_cols > 0)
  getwordpos $planet~stat_line $planet~pos "Ore"
  if ($planet~pos > 0)
    setvar $planet~planet_fuel_colonists_max $planet~parsed_cols
  end
  getwordpos $planet~stat_line $planet~pos "Org"
  if ($planet~pos > 0)
    setvar $planet~planet_org_colonists_max $planet~parsed_cols
  end
  getwordpos $planet~stat_line $planet~pos "Eq"
  if ($planet~pos > 0)
    setvar $planet~planet_equip_colonists_max $planet~parsed_cols
  end
end
goto :~planet~READPLANETTYPESTATS_WAIT
:planet~readstatsprod

gosub :~wsstsafety~clear
setvar $planet~stat_line CURRENTLINE
getwordpos $planet~stat_line $planet~pos ":1"
cuttext $planet~stat_line $planet~parsed_num ($planet~pos - 4) 4
striptext $planet~parsed_num " "
striptext $planet~parsed_num "│"

isnumber $planet~isnumber $planet~parsed_num
if ($planet~isnumber <> TRUE)
  setvar $planet~parsed_num 0
end
getwordpos $planet~stat_line $planet~pos "Fuel Ore"
if ($planet~pos > 0)
  setvar $planet~planet_fuel_colonists_rate $planet~parsed_num
end
getwordpos $planet~stat_line $planet~pos "Organics"
if ($planet~pos > 0)
  setvar $planet~planet_org_colonists_rate $planet~parsed_num
end
getwordpos $planet~stat_line $planet~pos "Equipment"
if ($planet~pos > 0)
  setvar $planet~planet_equip_colonists_rate $planet~parsed_num
end
goto :~planet~READPLANETTYPESTATS_WAIT
:planet~readplanettypestats_done

gosub :~wsstsafety~clear
return
:planet~landingsub



gosub :~planet~KILLLANDINGTRIGGERS
send "lz" #8 $planet~planet "*"
setvar $planet~successfulcitadel FALSE
setvar $planet~successfulplanet FALSE

setvar $planet~sucessfulcitadel FALSE
setvar $planet~sucessfulplanet FALSE
settextlinetrigger planet~NOPLANET :~planet~NOPLANET "There isn't a planet in this sector."
settextlinetrigger planet~NO_LAND :~planet~NO_LAND "since it couldn't possibly stand"
settextlinetrigger planet~PLANET :~planet~PLANET "Planet #"
settextlinetrigger planet~WRONGONE :~planet~WRONG_NUM "That planet is not in this sector."
settextlinetrigger planet~NOPLANETSCANNER :~planet~DISPLAYPLANET "<Destroy Planet>"
pause
:planet~noplanet

gosub :~planet~KILLLANDINGTRIGGERS
setvar $switchboard~message "No Planet in Sector!*"
gosub :~switchboard~switchboard
return
:planet~no_land

gosub :~planet~KILLLANDINGTRIGGERS
setvar $switchboard~message "This ship cannot land!*"
gosub :~switchboard~switchboard
return
:planet~displayplanet

killtrigger planet~PLANETPROMPT
send "*"
waiton "Planet #"
:planet~planet

getword CURRENTLINE $planet~pnum_ck 2
striptext $planet~pnum_ck "#"
gosub :~planet~KILLLANDINGTRIGGERS
if ($planet~pnum_ck <> $planet~planet)
  send "q"
  goto :~planet~WRONG_NUM
end
settexttrigger planet~WRONG_NUM :~planet~WRONG_NUM "That planet is not in this sector."
settexttrigger planet~PLANET :~planet~PLANET_PROMPT "Planet command"
pause
:planet~wrong_num

killtrigger planet~PLANET
send "**"
setvar $switchboard~message "Incorrect Planet Number*"
gosub :~switchboard~switchboard
return
:planet~planet_prompt

killtrigger planet~WRONG_NUM
setvar $planet~currentbotplanet $planet~planet
savevar $planet~currentbotplanet
savevar $planet~planet
setvar $planet~successfulplanet TRUE
setvar $planet~sucessfulplanet TRUE

if ($planet~land_and_lift = TRUE)
  send "m* * * q  "
  return
end

if ($planet~notakefigs <> TRUE)
  send "m* * * "
else
  setvar $planet~notakefigs FALSE
end

if ($planet~nocit = TRUE)
  setvar $planet~nocit FALSE
  return
end

send "c"

settexttrigger planet~BUILD_CIT :~planet~BUILD_CIT "Do you wish to construct one?"
settexttrigger planet~IN_CIT :~planet~IN_CIT "Citadel command"
settexttrigger planet~NOCITALLOWED :~planet~BUILD_CIT "Citadels are not allowed in FedSpace."
settexttrigger planet~CITNOTBUILTYET :~planet~BUILD_CIT "Be patient, your Citadel is not yet finished."
pause
:planet~build_cit

gosub :~planet~KILLLANDINGTRIGGERS
setvar $planet~startinglocation "Planet"
send "n"
return
:planet~in_cit

gosub :~planet~KILLLANDINGTRIGGERS
setvar $planet~successfulcitadel TRUE
setvar $planet~sucessfulcitadel TRUE
setvar $planet~startinglocation "Citadel"
return
:planet~pwarp



setvar $planet~do_scan FALSE
setvar $planet~pwarpsuccess FALSE
setvar $planet~msg ""
if ($planet~pwarp_scan = TRUE)
  setvar $planet~do_scan TRUE
end
setvar $planet~pwarp_scan FALSE
send "q *"
waiton "Planet #"
getword CURRENTLINE $planet~planet 2
striptext $planet~planet "#"
savevar $planet~planet

send "c p" $planet~warpto "*"

settextlinetrigger planet~PWARP_LOCK :~planet~PWARP_LOCK "Locating beam pinpointed"
settextlinetrigger planet~NO_PWARP_LOCK :~planet~NO_PWARP_LOCK "Your own fighters must be"
settextlinetrigger planet~ALREADY :~planet~ALREADY "You are already in that sector!"
settextlinetrigger planet~NO_ORE :~planet~NO_ORE "You do not have enough Fuel Ore"
settextlinetrigger planet~NO_PWARP :~planet~NOPWARP "This Citadel does not have a Planetary TransWarp"
settextlinetrigger planet~WRONG_NUMBER :~planet~WRONG_NUMBER "Invalid Sector number,"
pause
:planet~wrong_number

gosub :~wsstsafety~clear
setvar $planet~msg "Not a valid sector to pwarp to!"
setvar $switchboard~message "Not a valid sector to pwarp to!*"
gosub :~switchboard~switchboard
return
:planet~nopwarp

gosub :~wsstsafety~clear
setvar $planet~msg "Planet Does Not Have A Planetary TransWarp Drive!"
setvar $switchboard~message "Planet Does Not Have A Planetary TransWarp Drive!*"
gosub :~switchboard~switchboard
return
:planet~no_pwarp_lock

gosub :~wsstsafety~clear
setvar $planet~target $planet~warpto
setvar $player~target $planet~target
setvar $planet~msg "No fighter down at that location!"
gosub :~player~removefigfromdata
setvar $switchboard~message "No fighter down at that location!*"
gosub :~switchboard~switchboard
return
:planet~no_ore

gosub :~wsstsafety~clear
setvar $planet~msg "Not enough fuel for that pwarp."
setvar $switchboard~message "Not enough fuel for that pwarp.*"
gosub :~switchboard~switchboard
return
:planet~pwarp_lock

gosub :~wsstsafety~clear
send "y"

settextlinetrigger planet~PWARP_SUCCESS :~planet~PWARP_SUCCESS "-=-=-=- Planetary TransWarp Drive Engaged! -=-=-=-"
pause
:planet~pwarp_success
gosub :~wsstsafety~clear
setvar $planet~pwarpsuccess TRUE
setvar $planet~msg "Planet #"&$planet~planet&" moved to sector "&$planet~warpto&"."
setvar $switchboard~message $planet~msg&"*"
gosub :~switchboard~switchboard
setvar $planet~target $planet~warpto
setvar $player~target $planet~target
loadvar $planet~planet
isnumber $planet~test $planet~planet
if ($planet~test)
  if (($planet~planet <> ".") and ($planet~planet > 0))
    setsectorparameter $planet~planet "PSECTOR" $planet~target
  end
end

if ($planet~do_scan = TRUE)
  send "s"
  waiton "Warps to Sector(s) :"
  send "* "
end
return
:planet~already

gosub :~wsstsafety~clear
setvar $planet~pwarpsuccess TRUE
setvar $planet~msg "Planet already in that sector!."
setvar $switchboard~message "Planet already in that sector!.*"
gosub :~switchboard~switchboard
return
:planet~killlandingtriggers



killtrigger planet~NOPLANET
killtrigger planet~NO_LAND
killtrigger planet~PLANET
killtrigger planet~PLANETPROMPT
killtrigger planet~WRONGONE
killtrigger planet~IN_CIT
killtrigger planet~NOCITALLOWED
killtrigger planet~BUILD_CIT
killtrigger planet~CITNOTBUILTYET
killtrigger planet~NOPLANETSCANNER
return
:planet~landonplanetentercitadel




send "l "&$planet~planet&"*c* "
waiton "Fuel Ore"
getword CURRENTLINE $planet~planetfuel 6
striptext $planet~planetfuel ","
getword CURRENTLINE $planet~planet_fuel 6
striptext $planet~planet_fuel ","
send "/"
waiton "Creds"
getword CURRENTLINE $player~credits 4
striptext $player~credits "³Figs"
striptext $player~credits ","
return
:planet~loadplanetinfo



setvar $planet~planetcounter 1
loadvar $planet~planet_file
fileexists $planet~exists $planet~planet_file
:planet~count_the_planets

if ($planet~exists)
  setvar $planet~i 1
  readtoarray $planet~planet_file $planet~planet_array
  setarray $planet~planetlist $planet~planet_array 7
  while ($planet~i <= $planet~planet_array)
    setvar $planet~planetinf $planet~planet_array[$planet~i]
    getword $planet~planetinf $planet~planet_fuel_colonists_min 1
    getlength $planet~planet_fuel_colonists_min $planet~length1
    getword $planet~planetinf $planet~planet_fuel_colonists_max 2
    getlength $planet~planet_fuel_colonists_max $planet~length2
    getword $planet~planetinf $planet~planet_org_colonists_min 3
    getlength $planet~planet_org_colonists_min $planet~length3
    getword $planet~planetinf $planet~planet_org_colonists_max 4
    getlength $planet~planet_org_colonists_max $planet~length4
    getword $planet~planetinf $planet~planet_equip_colonists_min 5
    getlength $planet~planet_equip_colonists_min $planet~length5
    getword $planet~planetinf $planet~planet_equip_colonists_max 6
    getlength $planet~planet_equip_colonists_max $planet~length6
    getword $planet~planetinf $planet~planet_is_keeper 7
    getlength $planet~planet_is_keeper $planet~length7
    setvar $planet~startlen ($planet~length1 + ($planet~length2 + ($planet~length3 + ($planet~length4 + ($planet~length5 + ($planet~length6 + ($planet~length7 + 7)))))))
    getlength $planet~planetinf $planet~length_planet_name
    if ($planet~startlen < $planet~length_planet_name)
      cuttext $planet~planetinf $planet~planetname $planet~startlen 999
    else
      echo "*"&$planet~planetinf&" error during processing planets.*"
    end
    setvar $planet~planetlist[$planet~i] $planet~planetname
    setvar $planet~planetlist[$planet~i][1] $planet~planet_fuel_colonists_min
    setvar $planet~planetlist[$planet~i][2] $planet~planet_fuel_colonists_max
    setvar $planet~planetlist[$planet~i][3] $planet~planet_org_colonists_min
    setvar $planet~planetlist[$planet~i][4] $planet~planet_org_colonists_max
    setvar $planet~planetlist[$planet~i][5] $planet~planet_equip_colonists_min
    setvar $planet~planetlist[$planet~i][6] $planet~planet_equip_colonists_max
    setvar $planet~planetlist[$planet~i][7] $planet~planet_is_keeper
    add $planet~i 1
  end
  setvar $planet~planetcounter $planet~planet_array
  setvar $planet~planetstats TRUE
else
  echo "*No Planet File Found!*"
end
return
:planet~loadplanetprods



setvar $planet~planetcounter 0
setvar $planet~planetstats FALSE
loadvar $planet~planet_prods_file
fileexists $planet~exists $planet~planet_prods_file
if ($planet~exists)
  readtoarray $planet~planet_prods_file $planet~planet_prods_array
  setvar $planet~planet_prods_capacity $planet~planet_prods_array
  add $planet~planet_prods_capacity 100
  if ($planet~planet_prods_capacity < 100)
    setvar $planet~planet_prods_capacity 100
  end
  setarray $planet~planetprods $planet~planet_prods_capacity 3
  setvar $planet~i 1
  while ($planet~i <= $planet~planet_prods_array)
    setvar $planet~planetinf $planet~planet_prods_array[$planet~i]
    getword $planet~planetinf $planet~planet_starting_ore 1
    getlength $planet~planet_starting_ore $planet~len1
    getword $planet~planetinf $planet~planet_starting_org 2
    getlength $planet~planet_starting_org $planet~len2
    getword $planet~planetinf $planet~planet_starting_equ 3
    getlength $planet~planet_starting_equ $planet~len3
    setvar $planet~len ($planet~len1 + ($planet~len2 + ($planet~len3 + 3)))
    getlength $planet~planetinf $planet~pname_len
    if ($planet~len < $planet~pname_len)
      cuttext $planet~planetinf $planet~pname ($planet~len + 1) 999
      trim $planet~pname
      if (($planet~pname <> 0) and ($planet~pname <> ""))
        add $planet~planetcounter 1
        setvar $planet~planetprods[$planet~planetcounter] $planet~pname
        setvar $planet~planetprods[$planet~planetcounter][1] $planet~planet_starting_ore
        setvar $planet~planetprods[$planet~planetcounter][2] $planet~planet_starting_org
        setvar $planet~planetprods[$planet~planetcounter][3] $planet~planet_starting_equ
      end
    else
      echo "*"&$planet~planetinf&" error during processing planets.*"
    end
    add $planet~i 1
  end
else
  setarray $planet~planetprods 100 3
end
setvar $planet~i $planet~planetcounter
add $planet~i 1
setvar $planet~planetprods[$planet~i] 0
setvar $planet~planetstats TRUE
return
:planet~loadplanetcolos



loadvar $planet~planet_colos_file
if ($planet~planet_colos_file = 0)
  setvar $planet~planet_colos_file $bot~folder&"/planetcolos.cfg"
  savevar $planet~planet_colos_file
end
fileexists $planet~exists $planet~planet_colos_file
if ($planet~exists)
  readtoarray $planet~planet_colos_file $planet~colos_file_array
  setvar $planet~planet_colos_count $planet~colos_file_array
  setvar $planet~planet_colos_capacity $planet~planet_colos_count
  add $planet~planet_colos_capacity 100
  if ($planet~planet_colos_capacity < 100)
    setvar $planet~planet_colos_capacity 100
  end
  setarray $planet~planet_colos $planet~planet_colos_capacity 3
  setvar $planet~i 1
  setvar $planet~j 1
  while ($planet~i <= $planet~planet_colos_count)
    setvar $planet~planetinf $planet~colos_file_array[$planet~i]
    getwordpos $planet~planetinf $planet~pos "Class "
    if ($planet~pos > 0)
      cuttext $planet~planetinf $planet~planet_colos[$planet~j] $planet~pos 999
      getword $planet~planetinf $planet~planet_colos[$planet~j][1] 1
      getword $planet~planetinf $planet~planet_colos[$planet~j][2] 2
      getword $planet~planetinf $planet~planet_colos[$planet~j][3] 3
      add $planet~j 1
    end
    add $planet~i 1
  end
  setvar $planet~planet_colos_count ($planet~j - 1)
else
  setvar $planet~planet_colos_count 0
  setarray $planet~planet_colos 100 3
end
return
:planet~moveproduct
:planet~movefighters



loadvar $map~stardock
setvar $planet~movesuccess FALSE
setvar $planet~movesuccess FALSE
setvar $planet~movefailed FALSE
gosub :~player~currentprompt
setvar $planet~startingprompt $player~current_prompt
if ($player~current_prompt = "Citadel")
  send "q"
elseif ($player~current_prompt <> "Planet")
  setvar $switchboard~message "You must start from the Citadel or Planet prompt!*"
  gosub :~switchboard~switchboard
  return
end
if ($player~turns <= $bot~bot_turn_limit)
  return
end




gosub :~planet~GETPLANETINFO
setvar $planet~startingplanet $planet~planet




if ($planet~planettofill = 0)
  return
end

if ($planet~category = 6)
  goto :~planet~MOVECREDS
end

if (($planet~type <> "t") and (($planet~type <> "s") and ($planet~type <> "m")))
  return
end
if (($planet~moveholds = 0) and (($planet~moveamount = 0) and ($planet~moveextra = 0)))
  return
end
if (($planet~category < 1) or ($planet~category > 6))
  return
end
if ($planet~category = 4)
  loadvar $ship~ship_fighters_max
  isnumber $planet~test $ship~ship_fighters_max
  if (($planet~test = FALSE) or ($ship~ship_fighters_max <= 0))
    setvar $switchboard~message "Unable to determine ship fighter capacity.*"
    gosub :~switchboard~switchboard
    return
  end
  send "m n l*"
end

if ($planet~current_sector = $map~stardock)
  send "t n l1* t n l2* t n l3* s n l1* s n l2* s n l3* "
else
  send "q j y l "&$planet~startingplanet&"*"
end

gosub :~player~quikstats
setvar $player~turns ($player~turns - 1)
setvar $planet~count 0
if ($planet~burstsize <= 0)
  setvar $planet~burstsize 1000
end
:planet~moveproductloop

killtrigger planet~SUCCESS
killtrigger planet~EMPTY
killtrigger planet~FULL
killtrigger planet~SUCCESS_COLOS
killtrigger planet~EMPTY_COLOS

if ($player~turns <= $bot~bot_turn_limit)
  goto :~planet~MOVE_DONE
end
if ($player~total_holds <= 0)
  goto :~planet~MOVE_DONE
end
if (($planet~moveamount <= 0) and (($planet~moveholds <= 0) and ($planet~moveextra <= 0)))
  goto :~planet~MOVE_DONE
end

settexttrigger planet~EMPTY :~planet~MOVE_DONE "There aren't that many "
settexttrigger planet~FULL :~planet~MOVE_FAILED "They don't have room for that many "
settexttrigger planet~EMPTY_COLOS :~planet~MOVE_FAILED "There isn't room on the planet"

if ($planet~moveamount > 0)
  goto :~planet~MOVEAMOUNTLOOP
end

setvar $planet~loop 0
:planet~moveholdsloop

setvar $planet~i 0
while ($planet~i < $planet~burstsize)
  add $planet~i 1
  if ($planet~loop >= $planet~moveholds)
    goto :~planet~MOVEEXTRA
  end
  if ($planet~category = 4)
    setvar $planet~get $ship~ship_fighters_max
    gosub :~planet~SENDMOVEFIGHTERS
  else
    setvar $planet~get $player~total_holds
    gosub :~planet~SENDMOVEPRODUCT
  end
  add $planet~count $planet~get
  add $planet~loop 1
end
send "@"
waiton "Average Interval Lag"
goto :~planet~MOVEHOLDSLOOP
:planet~moveextra

if ($planet~moveextra > 0)
  setvar $planet~get $planet~moveextra
  if ($planet~category = 4)
    gosub :~planet~SENDMOVEFIGHTERS
  else
    gosub :~planet~SENDMOVEPRODUCT
  end
  add $planet~count $planet~get
end
goto :~planet~MOVE_DONE
:planet~moveamountloop

if ($planet~moveamount <= 0)
  goto :~planet~MOVE_DONE
end
setvar $planet~j 0
while ($planet~j < $planet~burstsize)
  add $planet~j 1
  if ($planet~moveamount <= 0)
    goto :~planet~MOVE_DONE
  end

  if ($planet~category = 4)
    setvar $planet~get $ship~ship_fighters_max
    if ($planet~moveamount >= $ship~ship_fighters_max)
      setvar $planet~get $ship~ship_fighters_max
    else
      setvar $planet~get $planet~moveamount
    end
  else
    if ($planet~moveamount >= $player~total_holds)
      setvar $planet~get $player~total_holds
    else
      setvar $planet~get $planet~moveamount
    end
  end
  if ($planet~category = 4)
    gosub :~planet~SENDMOVEFIGHTERS
  else
    gosub :~planet~SENDMOVEPRODUCT
  end
  add $planet~count $planet~get
  setvar $planet~moveamount ($planet~moveamount - $planet~get)
end
send "@"
waiton "Average Interval Lag"
goto :~planet~MOVEAMOUNTLOOP
:planet~sendmoveproduct

setvar $planet~move_dest_category $planet~category
if (($planet~type = "s") and ($planet~destcategory > 0))
  setvar $planet~move_dest_category $planet~destcategory
end
send "l j"&#8&$planet~startingplanet&"* j"&$planet~type&"* jt"&$planet~category&$planet~get&"* x q l j"&#8&$planet~planettofill&"* j"&$planet~type&"* jl"&$planet~move_dest_category&"* x q "
return
:planet~sendmovefighters

send "l j"&#8&$planet~startingplanet&"* j"&$planet~type&"* jt"&$planet~get&"* x q l j"&#8&$planet~planettofill&"* j"&$planet~type&"* jl"&$planet~get&"* x q "
return
:planet~move_failed

gosub :~wsstsafety~clear
setvar $planet~movefailed TRUE
setvar $planet~moveerror CURRENTLINE
if ($planet~current_sector <> $map~stardock)
  send "q q * * j y "
end
:planet~move_done

gosub :~wsstsafety~clear
setvar $planet~moveamount 0
setvar $planet~moveholds 0
setvar $planet~moveextra 0
setvar $planet~destcategory 0
if ($planet~movefailed = TRUE)
  setvar $planet~movesuccess FALSE
else
  setvar $planet~movesuccess TRUE
end
setvar $planet~macro "l "&$planet~startingplanet
if ($planet~category = 4)
  setvar $planet~macro $planet~macro&"* m n t*"
end

if ($planet~startingprompt = "Citadel")
  send $planet~macro&"* c"
  waiton "Citadel command"
else
  send $planet~macro&"*"
  waiton "Planet command"
end
if ($planet~movefailed = TRUE)
  setvar $planet~movesuccess FALSE
else
  setvar $planet~movesuccess TRUE
end
return
:planet~movecreds

gosub :~player~quikstats
setvar $planet~startingcredits $player~credits

send "c"
waiton "Citadel treasury contains"
getword CURRENTLINE $planet~citadel_credits 4
striptext $planet~citadel_credits ","

if (($planet~moveamount = 0) or ($planet~moveamount = ""))
  setvar $planet~moveamount $planet~citadel_credits
end

gosub :~planet~MOVECREDSVERIFYDESTINATION
if ($planet~movefailed = TRUE)
  setvar $planet~movesuccess FALSE
  return
end

if ($player~credits >= $planet~moveamount)
  send "q q l "&$planet~planettofill&"* ctt"&$planet~moveamount&"* q q l "&$planet~startingplanet&"* ctf"&$planet~moveamount&"* q q "
  setvar $planet~movesuccess TRUE
  return
end

while ($planet~moveamount > 0)
  setvar $planet~credstoget ($planet~moveamount - $player~credits)
  if ($planet~credstoget > 999999999)
    setvar $planet~credstoget (999999999 - $player~credits)
  end
  send "tf"&$planet~credstoget&"* "
  add $player~credits $planet~credstoget
  subtract $planet~moveamount $player~credits
  send "q q l "&$planet~planettofill&"* ctt"&$player~credits&"* q q l "&$planet~startingplanet&"* c"
  setvar $player~credits 0
end

send "tf"&$planet~startingcredits&"*"
waiton "You have "
getword CURRENTLINE $player~credits 3
striptext $player~credits ","
send "q q l "&$planet~startingplanet&"* "
goto :~planet~MOVE_DONE
:planet~movecredsverifydestination

gosub :~wsstsafety~clear
send "q q l "&$planet~planettofill&"*"
settexttrigger planet~MOVECREDSDESTINATIONOK :~planet~MOVECREDSDESTINATIONOK "Planet command"
settextlinetrigger planet~MOVECREDSDESTINATIONMISSING :~planet~MOVECREDSDESTINATIONMISSING "That planet is not in this sector."
settextlinetrigger planet~MOVECREDSDESTINATIONINVALID :~planet~MOVECREDSDESTINATIONINVALID "Invalid registry number, landing aborted."
pause
:planet~movecredsdestinationok

gosub :~wsstsafety~clear
send "c"
settexttrigger planet~MOVECREDSDESTINATIONCITADEL :~planet~MOVECREDSDESTINATIONCITADEL "Citadel command"
settexttrigger planet~MOVECREDSDESTINATIONBUILD :~planet~MOVECREDSDESTINATIONBUILD "Do you wish to construct one?"
settexttrigger planet~MOVECREDSDESTINATIONNOCITADEL :~planet~MOVECREDSDESTINATIONNOCITADEL "Citadels are not allowed in FedSpace."
settexttrigger planet~MOVECREDSDESTINATIONNOCITADEL2 :~planet~MOVECREDSDESTINATIONNOCITADEL "Be patient, your Citadel is not yet finished."
pause
:planet~movecredsdestinationcitadel

gosub :~wsstsafety~clear
send "q q l "&$planet~startingplanet&"* c"
waiton "Citadel command"
return
:planet~movecredsdestinationmissing

gosub :~wsstsafety~clear
setvar $planet~movefailed TRUE
setvar $planet~moveerror "Destination planet "&$planet~planettofill&" is not in this sector."
send "q l "&$planet~startingplanet&"*"
waiton "Planet command"
return
:planet~movecredsdestinationinvalid

gosub :~wsstsafety~clear
setvar $planet~movefailed TRUE
setvar $planet~moveerror "Destination planet "&$planet~planettofill&" is invalid."
send "l "&$planet~startingplanet&"*"
waiton "Planet command"
return
:planet~movecredsdestinationbuild

gosub :~wsstsafety~clear
setvar $planet~movefailed TRUE
setvar $planet~moveerror "Destination planet "&$planet~planettofill&" does not have an accessible citadel."
send "n q l "&$planet~startingplanet&"*"
waiton "Planet command"
return
:planet~movecredsdestinationnocitadel

gosub :~wsstsafety~clear
setvar $planet~movefailed TRUE
setvar $planet~moveerror "Destination planet "&$planet~planettofill&" does not have an accessible citadel."
send "q l "&$planet~startingplanet&"*"
waiton "Planet command"
return
:planet~stripplanet



gosub :~player~currentprompt
setvar $planet~strip_startingplanet 0
setvar $planet~strip_restore_ship_fighters FALSE
gosub :~player~currentprompt
setvar $planet~strip_startingprompt $player~current_prompt
if ($planet~strip_startingprompt = "Citadel")
  send "q"
elseif ($planet~strip_startingprompt = "Command")
  if ($planet~planettofill = 0)
    setvar $switchboard~message "No destination planet selected to fill!*"
    gosub :~switchboard~switchboard
    return
  end
  setvar $planet~nocit TRUE
  setvar $planet~planet $planet~planettofill
  gosub :~planet~LANDINGSUB
elseif ($planet~strip_startingprompt <> "Planet")
  setvar $switchboard~message "You must start from the Citadel, Planet or Command prompt!*"
  gosub :~switchboard~switchboard
  return
end
if ($planet~planettostrip <= 0)
  setvar $switchboard~message "No planet selected to strip!*"
  gosub :~switchboard~switchboard
  return
end
if ($planet~planettostrip = $planet~planettofill)
  setvar $switchboard~message "Source and destination planets are the same; skipping strip.*"
  gosub :~switchboard~switchboard
  return
end
gosub :~planet~GETPLANETINFO
isnumber $planet~test $planet~planet
if ($planet~test = FALSE)
  setvar $switchboard~message "Could not read source planet info, halting strip.*"
  gosub :~switchboard~switchboard
  halt
end
if ($planet~planet <= 0)
  setvar $switchboard~message "Could not read source planet info, halting strip.*"
  gosub :~switchboard~switchboard
  halt
end
if ($planet~strip_startingprompt <> "Command")
  setvar $planet~strip_startingplanet $planet~planet
end
setvar $planet~countfuel 0
setvar $planet~countorganics 0
setvar $planet~countequipment 0
setvar $planet~countcolonists 0
setvar $planet~oretofill ($planet~planet_fuel_max - $planet~planet_fuel)
setvar $planet~orgtofill ($planet~planet_organics_max - $planet~planet_organics)
setvar $planet~equtofill ($planet~planet_equipment_max - $planet~planet_equipment)
setvar $planet~figstofill ($planet~planet_fighters_max - $planet~planet_fighters)
setvar $planet~fuelcolstofill 999999999
setvar $planet~orgcolstofill 999999999
setvar $planet~equcolstofill 999999999
if ($planet~skip_over_99)
  if (($planet~planet_fuel_max > 0) and (($planet~planet_fuel * 100) > ($planet~planet_fuel_max * 99)))
    setvar $planet~oretofill 0
  end
  if (($planet~planet_organics_max > 0) and (($planet~planet_organics * 100) > ($planet~planet_organics_max * 99)))
    setvar $planet~orgtofill 0
  end
  if (($planet~planet_equipment_max > 0) and (($planet~planet_equipment * 100) > ($planet~planet_equipment_max * 99)))
    setvar $planet~equtofill 0
  end
  if (($planet~planet_fighters_max > 0) and (($planet~planet_fighters * 100) > ($planet~planet_fighters_max * 99)))
    setvar $planet~figstofill 0
  end
  if ($planet~planet_fuel_colonists_max > 0)
    setvar $planet~fuelcolstofill ($planet~planet_fuel_colonists_max - $planet~planet_fuel_colonists)
    if (($planet~planet_fuel_colonists * 100) > ($planet~planet_fuel_colonists_max * 99))
      setvar $planet~fuelcolstofill 0
    end
  end
  if ($planet~planet_organics_colonists_max > 0)
    setvar $planet~orgcolstofill ($planet~planet_organics_colonists_max - $planet~planet_organics_colonists)
    if (($planet~planet_organics_colonists * 100) > ($planet~planet_organics_colonists_max * 99))
      setvar $planet~orgcolstofill 0
    end
  end
  if ($planet~planet_equipment_colonists_max > 0)
    setvar $planet~equcolstofill ($planet~planet_equipment_colonists_max - $planet~planet_equipment_colonists)
    if (($planet~planet_equipment_colonists * 100) > ($planet~planet_equipment_colonists_max * 99))
      setvar $planet~equcolstofill 0
    end
  end
end
setvar $planet~spacebuffer $player~total_holds
if ($planet~spacebuffer <= 0)
  setvar $planet~spacebuffer 1
end
if ($planet~oretofill <= $planet~spacebuffer)
  setvar $planet~oretofill 0
else
  subtract $planet~oretofill $planet~spacebuffer
end
if ($planet~orgtofill <= $planet~spacebuffer)
  setvar $planet~orgtofill 0
else
  subtract $planet~orgtofill $planet~spacebuffer
end
if ($planet~equtofill <= $planet~spacebuffer)
  setvar $planet~equtofill 0
else
  subtract $planet~equtofill $planet~spacebuffer
end
send "q"
if ($ship~ship_fighters_max <= 0)
  gosub :~ship~getshipstats
end
if ($planet~figstofill < $ship~ship_fighters_max)
  setvar $planet~figstofill 0
end
if (($planet~oretofill <= 0) and (($planet~orgtofill <= 0) and (($planet~equtofill <= 0) and ($planet~figstofill <= 0))))
  goto :~planet~STRIP_DONEWITHTHISPLANET
end
send "l "&$planet~planettostrip&"*   "
gosub :~planet~GETPLANETINFO
if ($planet~emptyfuel)
  if ($planet~oretofill <= 0)
    setvar $planet~amount_to_strip 0
  else
    setvar $planet~amount_to_strip $planet~planet_fuel
    if ($planet~amount_to_strip > $planet~oretofill)
      setvar $planet~amount_to_strip $planet~oretofill
    end
  end
  if ($planet~amount_to_strip > 0)
    setvar $planet~category 1
    setvar $planet~type "t"
    setvar $planet~moveholds 0
    setvar $planet~moveextra 0
    setvar $planet~moveamount $planet~amount_to_strip
    gosub :~planet~MOVEPRODUCT
    if ($planet~movesuccess = FALSE)
      goto :~planet~STRIP_MOVE_FAILED
    end
    add $planet~countfuel $planet~count
  end
end
if ($planet~emptyorganics)
  if ($planet~orgtofill <= 0)
    setvar $planet~amount_to_strip 0
  else
    setvar $planet~amount_to_strip $planet~planet_organics
    if ($planet~amount_to_strip > $planet~orgtofill)
      setvar $planet~amount_to_strip $planet~orgtofill
    end
  end
  if ($planet~amount_to_strip > 0)
    setvar $planet~category 2
    setvar $planet~type "t"
    setvar $planet~moveholds 0
    setvar $planet~moveextra 0
    setvar $planet~moveamount $planet~amount_to_strip
    gosub :~planet~MOVEPRODUCT
    if ($planet~movesuccess = FALSE)
      goto :~planet~STRIP_MOVE_FAILED
    end
    add $planet~countorganics $planet~count
  end
end
if ($planet~emptyequipment)
  if ($planet~equtofill <= 0)
    setvar $planet~amount_to_strip 0
  else
    setvar $planet~amount_to_strip $planet~planet_equipment
    if ($planet~amount_to_strip > $planet~equtofill)
      setvar $planet~amount_to_strip $planet~equtofill
    end
  end
  if ($planet~amount_to_strip > 0)
    setvar $planet~category 3
    setvar $planet~type "t"
    setvar $planet~moveholds 0
    setvar $planet~moveextra 0
    setvar $planet~moveamount $planet~amount_to_strip
    gosub :~planet~MOVEPRODUCT
    if ($planet~movesuccess = FALSE)
      goto :~planet~STRIP_MOVE_FAILED
    end
    add $planet~countequipment $planet~count
  end
end
if ($planet~emptyfuelcolos)
  setvar $planet~amount_to_strip $planet~planet_fuel_colonists
  if ($planet~skip_over_99)
    if ($planet~fuelcolstofill <= 0)
      setvar $planet~amount_to_strip 0
    elseif ($planet~amount_to_strip > $planet~fuelcolstofill)
      setvar $planet~amount_to_strip $planet~fuelcolstofill
    end
  end
  if ($planet~amount_to_strip > 0)
    setvar $planet~category 1
    setvar $planet~type "s"
    setvar $planet~moveholds 0
    setvar $planet~moveextra 0
    setvar $planet~moveamount $planet~amount_to_strip
    gosub :~planet~MOVEPRODUCT
    if ($planet~movesuccess = FALSE)
      goto :~planet~STRIP_MOVE_FAILED
    end
    add $planet~countcolonists $planet~count
  end
end
if ($planet~emptyorgcolos)
  setvar $planet~amount_to_strip $planet~planet_organics_colonists
  if ($planet~skip_over_99)
    if ($planet~orgcolstofill <= 0)
      setvar $planet~amount_to_strip 0
    elseif ($planet~amount_to_strip > $planet~orgcolstofill)
      setvar $planet~amount_to_strip $planet~orgcolstofill
    end
  end
  if ($planet~amount_to_strip > 0)
    setvar $planet~category 2
    setvar $planet~type "s"
    setvar $planet~moveholds 0
    setvar $planet~moveextra 0
    setvar $planet~moveamount $planet~amount_to_strip
    gosub :~planet~MOVEPRODUCT
    if ($planet~movesuccess = FALSE)
      goto :~planet~STRIP_MOVE_FAILED
    end
    add $planet~countcolonists $planet~count
  end
end
if ($planet~emptyequcolos)
  setvar $planet~amount_to_strip $planet~planet_equipment_colonists
  if ($planet~skip_over_99)
    if ($planet~equcolstofill <= 0)
      setvar $planet~amount_to_strip 0
    elseif ($planet~amount_to_strip > $planet~equcolstofill)
      setvar $planet~amount_to_strip $planet~equcolstofill
    end
  end
  if ($planet~amount_to_strip > 0)
    setvar $planet~category 3
    setvar $planet~type "s"
    setvar $planet~moveholds 0
    setvar $planet~moveextra 0
    setvar $planet~moveamount $planet~amount_to_strip
    gosub :~planet~MOVEPRODUCT
    if ($planet~movesuccess = FALSE)
      goto :~planet~STRIP_MOVE_FAILED
    end
    add $planet~countcolonists $planet~count
  end
end
send "q "

if ($planet~emptyfigs)
  if (($planet~figstofill <= 0) or ($planet~figstofill < $ship~ship_fighters_max))
    goto :~planet~STRIP_DONEWITHTHISPLANET
  end
  setvar $planet~amount_to_strip $planet~planet_fighters
  if ($planet~amount_to_strip > $planet~figstofill)
    setvar $planet~amount_to_strip $planet~figstofill
  end

  while ($planet~amount_to_strip > 0)
    setvar $planet~strip_restore_ship_fighters TRUE
    send "l "&$planet~planettofill&"* m n l* q "
    :planet~tryfighters
    killtrigger planet~SUCCESS
    killtrigger planet~EMPTYEMPTY
    killtrigger planet~FULLFILL
    killtrigger planet~FULLFILL2
    killtrigger planet~EMPTY
    send "l j"&#8&$planet~planettostrip&"* jmnt*x q l j"&#8&$planet~planettofill&"* jmnl*x q "
    settexttrigger planet~SUCCESS :~planet~TRYFIGHTERS "The Fighters join your battle force."
    settexttrigger planet~EMPTYEMPTY :~planet~STRIP_DONEWITHTHISPLANET "There isn't room on the planet"
    settexttrigger planet~FULLFILL :~planet~STRIP_DONEWITHTHISPLANET "They don't have room for that many "
    settexttrigger planet~FULLFILL2 :~planet~STRIP_DONEWITHTHISPLANET "You can't put more than"
    settexttrigger planet~EMPTY :~planet~STRIP_DONEWITHTHISPLANET "How many Fighters do you want to take (0 Max) [0]"
    pause
  end
end
:planet~strip_donewiththisplanet

gosub :~wsstsafety~clear
if ($planet~strip_startingplanet = 0)
  return
end
setvar $planet~planet $planet~strip_startingplanet
setvar $planet~nocit TRUE
gosub :~planet~LANDINGSUB
if ($planet~strip_restore_ship_fighters)
  send "m n t*"
  waiton "Planet command"
end



return
:planet~strip_move_failed

getwordpos $planet~moveerror $planet~strip_full_pos "They don't have room for that many"
getwordpos $planet~moveerror $planet~strip_empty_colos_pos "There isn't room on the planet"
if (($planet~strip_full_pos > 0) or ($planet~strip_empty_colos_pos > 0))
  goto :~planet~STRIP_DONEWITHTHISPLANET
end
setvar $switchboard~message "Failed to move product, halting.*"
gosub :~switchboard~switchboard
halt
:planet~qset



if (($planet~qset_setting = 0) or ($planet~qset_setting = ""))
  setvar $switchboard~message "Quasar Cannon settings are not defined.*"
  gosub :~switchboard~switchboard
  return
end
if (($planet~qset_type = 0) or ($planet~qset_type = ""))
  setvar $switchboard~message "Quasar Cannon type is not defined.*"
  gosub :~switchboard~switchboard
  return
end

gosub :~player~currentprompt
setvar $planet~startinglocation $player~current_prompt

setvar $planet~totaldamage 0
setvar $planet~cannontype $planet~qset_type
setvar $planet~qset_type 0
setvar $planet~cannondamage $planet~qset_setting
setvar $planet~qset_setting 0

if ($planet~startinglocation = "Citadel")
  send "q"
elseif ($planet~startinglocation <> "Planet")
  setvar $switchboard~message "Qset must start from the Citadel or Planet prompt!*"
  gosub :~switchboard~switchboard
  return
end

gosub :~planet~GETPLANETINFO

if ($planet~citadel < 3)
  setvar $switchboard~message "Planet number " $planet~planet " does not have a quasar cannon.*"
  gosub :~switchboard~switchboard
  if (($planet~citadel > 0) and ($planet~startinglocation = "Citadel"))
    send "c "
  end
end

send "c "
if ($planet~cannontype = "s")
  setvar $planet~percenttoset (((3 * $planet~cannondamage) * 100) / $planet~planet_fuel)
  if (((($planet~planet_fuel * $planet~percenttoset) / 100) / 3) < $planet~cannondamage)
    add $planet~percenttoset 1
  end
  if ($planet~percenttoset > 100)
    setvar $planet~percenttoset 100
  end
  add $planet~totaldamage ((($planet~planet_fuel * $planet~percenttoset) / 100) / 3)
  send "l s "&$planet~percenttoset&"* "
  setvar $planet~damagetype "Sector"
else
  if ($planet~mbbs)
    setvar $planet~percenttoset ((($planet~cannondamage / 2) * 100) / $planet~planet_fuel)
    if (((($planet~planet_fuel * $planet~percenttoset) / 100) * 2) < $planet~cannondamage)
      add $planet~percenttoset 1
    end
  else
    setvar $planet~percenttoset (((2 * $planet~cannondamage) * 100) / $planet~planet_fuel)
    if (((($planet~planet_fuel * $planet~percenttoset) / 100) / 2) < $planet~cannondamage)
      add $planet~percenttoset 1
    end
    if ($planet~percenttoset > 100)
      setvar $planet~percenttoset 100
    end
    if ($planet~mbbs)
      add $planet~totaldamage ((($planet~planet_fuel * $planet~percenttoset) / 100) * 2)
    else
      add $planet~totaldamage ((($planet~planet_fuel * $planet~percenttoset) / 100) / 2)
    end
    send "l a "&$planet~percenttoset&"* "
    setvar $planet~damagetype "Atmosphere"
  end
end
if ($planet~startinglocation = "Planet")
  send "q "
end
waiton "What level do you want"
setvar $switchboard~message "Quasar Cannon on planet "&$planet~planet&" is set to "&$planet~totaldamage&". ("&$planet~damagetype&")*"
gosub :~switchboard~switchboard
return

# WSST player helpers
:player~currentprompt


















































































































































































killtrigger player~PROMPT
killtrigger player~PROMPT_DELAY
settexttrigger player~PROMPT :~player~ALLPROMPTSCATCH #145&#8
setdelaytrigger player~PROMPT_DELAY :~player~CURRENT_PROMPT_DELAY 5000
send #145
pause
:player~current_prompt_delay

settextouttrigger player~ATKEYS :~player~CURRENT_PROMPT_AT_KEYS
setdelaytrigger player~PROMPT_DELAY :~player~VERIFYDELAY 30000
pause
:player~current_prompt_at_keys

getouttext $player~out
send $player~out
killtrigger player~PROMPT_DELAY
return
:player~allpromptscatch

killtrigger player~PROMPT_DELAY
gosub :~player~PARSE_CURRENT_PROMPT_LINE
setvar $player~startinglocation $player~current_prompt
return
:player~parse_current_prompt_line



setvar $player~ansiline CURRENTANSILINE
setvar $player~self_destruct_prompt FALSE
getwordpos $player~ansiline $player~pos "ARE YOU SURE CAPTAIN? (Y/N) [N]"
if ($player~pos > 0)
  setvar $player~self_destruct_prompt TRUE
end
setvar $player~full_current_prompt CURRENTLINE
striptext $player~full_current_prompt #145
striptext $player~full_current_prompt #8
getword $player~full_current_prompt $player~current_prompt 1
if ($player~current_prompt = 0)
  setvar $player~full_current_prompt CURRENTANSILINE
  striptext $player~full_current_prompt #145
  striptext $player~full_current_prompt #8
  getword $player~full_current_prompt $player~current_prompt 1
end
striptext $player~current_prompt #145
striptext $player~current_prompt #8
return
:player~verifydelay

gosub :~wsstsafety~clear
disconnect
:player~formatnumberforspaces



if ($player~inputvariable < 10)
  setvar $player~outputvariable "    "&$player~inputvariable
elseif ($player~inputvariable < 100)
  setvar $player~outputvariable "   "&$player~inputvariable
elseif ($player~inputvariable < 1000)
  setvar $player~outputvariable "  "&$player~inputvariable
elseif ($player~inputvariable < 10000)
  setvar $player~outputvariable " "&$player~inputvariable
else
  setvar $player~outputvariable $player~inputvariable
end
return
:player~quikstats













































































































































































































































setvar $player~current_prompt "Undefined"
setvar $player~quikstats_retry 0
if ($player~towed = 0)
  setvar $player~towed ""
end
loadvar $player~unlimitedgame
:player~trypromptagain

killtrigger player~TOOLONGPROMPT
killtrigger player~NOPROMPT
killtrigger player~PROMPT
killtrigger player~STATLINETRIG
killtrigger player~GETLINE2
settextlinetrigger player~PROMPT :~player~ALLPROMPTS #145&#8
settextlinetrigger player~STATLINETRIG :~player~STATSTART #179
setdelaytrigger player~TOOLONGPROMPT :~player~TRYPROMPTAGAIN 10000
send #145&"/"
pause
:player~allprompts

gosub :~player~PARSE_CURRENT_PROMPT_LINE
settextlinetrigger player~PROMPT :~player~ALLPROMPTS #145&#8
pause
:player~statstart

killtrigger player~PROMPT
setvar $player~stats ""
setvar $player~wordy ""
:player~statsline

killtrigger player~STATLINETRIG
killtrigger player~GETLINE2
setvar $player~line2 CURRENTLINE
replacetext $player~line2 #179 " "
striptext $player~line2 ","
setvar $player~stats $player~stats&$player~line2
getwordpos $player~line2 $player~pos "Ship"
if ($player~pos > 0)
  goto :~player~GOTSTATS
end
settextlinetrigger player~GETLINE2 :~player~STATSLINE
pause
:player~gotstats


killtrigger player~TOOLONGPROMPT
killtrigger player~GETLINE2
setvar $player~stats $player~stats&" @@@"
getwordpos $player~stats $player~pos "Sect "
while ($player~pos = 0)
  add $player~quikstats_retry 1
  if ($player~quikstats_retry <= 3)
    goto :~player~TRYPROMPTAGAIN
  end
end
getwordpos $player~stats $player~pos "Figs "
if ($player~pos = 0)
  add $player~quikstats_retry 1
  if ($player~quikstats_retry <= 3)
    goto :~player~TRYPROMPTAGAIN
  end
end
setvar $player~current_word 1
getword $player~stats $player~wordy $player~current_word
:player~parsestats

if ($player~wordy <> "@@@")
  if ($player~wordy = "Sect")
    getword $player~stats $player~current_sector ($player~current_word + 1)
  elseif ($player~wordy = "Turns")
    getword $player~stats $player~turns ($player~current_word + 1)
    if ($player~unlimitedgame = TRUE)
      setvar $player~turns 65000
    end
  elseif ($player~wordy = "Creds")
    getword $player~stats $player~credits ($player~current_word + 1)
  elseif ($player~wordy = "Figs")
    getword $player~stats $player~fighters ($player~current_word + 1)
    savevar $player~fighters
  elseif ($player~wordy = "Shlds")
    getword $player~stats $player~shields ($player~current_word + 1)
    savevar $player~shields
  elseif ($player~wordy = "Hlds")
    getword $player~stats $player~total_holds ($player~current_word + 1)
  elseif ($player~wordy = "Ore")
    getword $player~stats $player~ore_holds ($player~current_word + 1)
  elseif ($player~wordy = "Org")
    getword $player~stats $player~organic_holds ($player~current_word + 1)
  elseif ($player~wordy = "Equ")
    getword $player~stats $player~equipment_holds ($player~current_word + 1)
  elseif ($player~wordy = "Col")
    getword $player~stats $player~colonist_holds ($player~current_word + 1)
  elseif ($player~wordy = "Phot")
    getword $player~stats $player~photons ($player~current_word + 1)
  elseif ($player~wordy = "Armd")
    getword $player~stats $player~armids ($player~current_word + 1)
  elseif ($player~wordy = "Lmpt")
    getword $player~stats $player~limpets ($player~current_word + 1)
  elseif ($player~wordy = "GTorp")
    getword $player~stats $player~genesis ($player~current_word + 1)
  elseif ($player~wordy = "TWarp")
    getword $player~stats $player~twarp_type ($player~current_word + 1)
  elseif ($player~wordy = "Clks")
    getword $player~stats $player~cloaks ($player~current_word + 1)
  elseif ($player~wordy = "Beacns")
    getword $player~stats $player~beacons ($player~current_word + 1)
  elseif ($player~wordy = "AtmDt")
    getword $player~stats $player~atomic ($player~current_word + 1)
  elseif ($player~wordy = "Corbo")
    getword $player~stats $player~corbo ($player~current_word + 1)
  elseif ($player~wordy = "EPrb")
    getword $player~stats $player~eprobes ($player~current_word + 1)
  elseif ($player~wordy = "MDis")
    getword $player~stats $player~mine_disruptors ($player~current_word + 1)
  elseif ($player~wordy = "PsPrb")
    getword $player~stats $player~psychic_probe ($player~current_word + 1)
  elseif ($player~wordy = "PlScn")
    getword $player~stats $player~planet_scanner ($player~current_word + 1)
  elseif ($player~wordy = "LRS")
    getword $player~stats $player~scan_type ($player~current_word + 1)
  elseif ($player~wordy = "Aln")
    getword $player~stats $player~alignment ($player~current_word + 1)
  elseif ($player~wordy = "Exp")
    getword $player~stats $player~experience ($player~current_word + 1)
  elseif ($player~wordy = "Corp")
    getword $player~stats $player~corp ($player~current_word + 1)
    setvar $player~corpnumber $player~corp
    savevar $player~corpnumber
  elseif ($player~wordy = "Ship")
    getword $player~stats $player~ship_number ($player~current_word + 1)
    getword $player~stats $player~ship_type ($player~current_word + 2)
  end
  add $player~current_word 1
  getword $player~stats $player~wordy $player~current_word
  goto :~player~PARSESTATS
end
if ($player~current_prompt = "Undefined")
  settextlinetrigger player~PROMPTAFTERSTATS :~player~PROMPTAFTERSTATS #145&#8
  setdelaytrigger player~NOPROMPT :~player~NOPROMPT 1000
  pause
end
goto :~player~DONEQUIKSTATS
:player~promptafterstats

killtrigger player~NOPROMPT
gosub :~player~PARSE_CURRENT_PROMPT_LINE
goto :~player~DONEQUIKSTATS
:player~noprompt

killtrigger player~PROMPTAFTERSTATS
goto :~player~DONEQUIKSTATS
:player~donequikstats

gosub :~wsstsafety~checkstats
killtrigger player~STATLINETRIG
killtrigger player~GETLINE2
killtrigger player~PROMPT
setvar $player~empty_holds $player~total_holds
subtract $player~empty_holds $player~ore_holds
subtract $player~empty_holds $player~organic_holds
subtract $player~empty_holds $player~equipment_holds
subtract $player~empty_holds $player~colonist_holds
savevar $player~unlimitedgame
if ($player~save)
  savevar $player~corp
  savevar $player~credits
  savevar $player~current_sector
  savevar $player~turns
  savevar $player~fighters
  savevar $player~shields
  savevar $player~total_holds
  savevar $player~ore_holds
  savevar $player~organic_holds
  savevar $player~equipment_holds
  savevar $player~colonist_holds
  savevar $player~empty_holds
  savevar $player~photons
  savevar $player~armids
  savevar $player~limpets
  savevar $player~genesis
  savevar $player~twarp_type
  savevar $player~cloaks
  savevar $player~beacons
  savevar $player~atomic
  savevar $player~corbo
  savevar $player~eprobes
  savevar $player~mine_disruptors
  savevar $player~psychic_probe
  savevar $player~planet_scanner
  savevar $player~scan_type
  savevar $player~alignment
  savevar $player~experience
  savevar $player~ship_number
  savevar $player~trader_name
end
return
:player~getcourse







































































































































































































































































































if (($player~destination <= 0) or ($player~destination = ""))
  setvar $player~courselength 0
  return
end
if (($player~starting_point <= 0) or ($player~starting_point = ""))
  setvar $player~starting_point CURRENTSECTOR
end


getcourse $player~course $player~starting_point $player~destination
if ($player~course > 0)
  setvar $player~courselength ($player~course + 1)
  return
end

setvar $player~sectors ""
setarray $player~course 80
settextlinetrigger player~SECTORLINETRIG :~player~SECTORSLINE " > "
send "^f"&$player~starting_point&"*"&$player~destination&"*"
pause
:player~gotsectors

setvar $player~sectors $player~sectors&" :::"
setvar $player~courselength 0
setvar $player~index 1
goto :~player~KEEPGOING
:player~keepgoing

getword $player~sectors $player~course[$player~index] $player~index
while ($player~course[$player~index] <> ":::")
  add $player~courselength 1
  add $player~index 1
  getword $player~sectors $player~course[$player~index] $player~index
end
return
:player~sectorsline






killtrigger player~SECTORLINETRIG
killtrigger player~SECTORLINETRIG2
killtrigger player~SECTORLINETRIG3
killtrigger player~SECTORLINETRIG4
killtrigger player~DONEPATH
killtrigger player~DONEPATH2
setvar $player~line CURRENTLINE
replacetext $player~line ">" " "
striptext $player~line "("
striptext $player~line ")"
setvar $player~line $player~line&" "
getwordpos $player~line $player~pos "So what's the point?"
getwordpos $player~line $player~pos2 ": ENDINTERROG"
getwordpos $player~line $player~pos3 " No route within "

if (($player~pos > 0) or ($player~pos2 > 0) or ($player~pos3 > 0))
  goto :~player~NOPATH
end
getwordpos $player~line $player~pos " sector "
getwordpos $player~line $player~pos2 "TO"

if (($player~pos <= 0) and ($player~pos2 <= 0))
  setvar $player~sectors $player~sectors&" "&$player~line
end
getwordpos $player~line $player~pos " "&$player~destination&" "
getwordpos $player~line $player~pos2 "("&$player~destination&")"
getwordpos $player~line $player~pos3 "TO"

if ((($player~pos > 0) or ($player~pos2 > 0)) and ($player~pos3 <= 0))
  send "* q "
  goto :~player~GOTSECTORS
end
settextlinetrigger player~SECTORLINETRIG :~player~SECTORSLINE " > "
settextlinetrigger player~SECTORLINETRIG2 :~player~SECTORSLINE " "&$player~destination&" "
settextlinetrigger player~SECTORLINETRIG3 :~player~SECTORSLINE " "&$player~destination
settextlinetrigger player~SECTORLINETRIG4 :~player~SECTORSLINE "("&$player~destination&")"
settextlinetrigger player~DONEPATH :~player~SECTORSLINE "So what's the point?"
settextlinetrigger player~DONEPATH2 :~player~SECTORSLINE ": ENDINTERROG"

pause
:player~nopath

send "q '{" $switchboard~bot_name "} - No path to that sector, cannot mow!*"
setvar $player~course 0
setvar $player~courselength 0
return
:player~addfigtodata






while (($player~target > 0) and ($player~target <= SECTORS))
  setsectorparameter $player~target "FIGSEC" TRUE
end
return
:player~removefigfromdata



getsectorparameter $player~target "FIGSEC" $player~check
if ($player~check = TRUE)
  getsectorparameter 2 "FIG_COUNT" $player~figcount
  setsectorparameter 2 "FIG_COUNT" ($player~figcount - 1)
end
setsectorparameter $player~target "FIGSEC" FALSE
return
:player~msgs_off


































setvar $player~was_silent FALSE
setvar $player~was_silent FALSE
:player~msgs_off_again

settexttrigger player~ONMSGS_ON :~player~ONMSGS_ON "Displaying all messages."
settexttrigger player~ONMSGS_OFF :~player~ONMSGS_OFF "Silencing all messages."
send "|"
pause
:player~onmsgs_on

killtrigger player~ONMSGS_OFF
setvar $player~was_silent TRUE
setvar $player~was_silent TRUE
goto :~player~MSGS_OFF_AGAIN
:player~onmsgs_off

killtrigger player~ONMSGS_ON
return
:player~msgs_on



setvar $player~was_silent TRUE
setvar $player~was_silent TRUE
:player~msgs_on_again

settexttrigger player~ONMSGS_ON2 :~player~ONMSGS_ON2 "Displaying all messages."
settexttrigger player~ONMSGS_OFF2 :~player~ONMSGS_OFF2 "Silencing all messages."
send "|"
pause
:player~onmsgs_off2

killtrigger player~ONMSGS_ON2
setvar $player~was_silent FALSE
setvar $player~was_silent FALSE
goto :~player~MSGS_ON_AGAIN
:player~onmsgs_on2

killtrigger player~ONMSGS_OFF2
return

# WSST switchboard helpers
:switchboard~switchboard
if (($switchboard~message = 0) or ($switchboard~message = ""))
  return
end
setvar $switchboard~discord_ignore "-- "

setvar $switchboard~discord_ignore_length 3

getdeafclients $switchboard~botisdeaf
loadvar $bot~botisdeaf
loadvar $bot~mode
loadvar $bot~command
loadvar $bot~user_command_line
loadvar $bot~silent_running
loadvar $bot~only_help
loadvar $switchboard~nodiscord
loadvar $switchboard~fedspace_output

if ($switchboard~nodiscord <> TRUE)
  getwordpos " "&$bot~user_command_line&" " $switchboard~pos " nodiscord "
  if ($switchboard~pos > 0)
    setvar $switchboard~nodiscord TRUE
  end
end

if ($switchboard~fedspace_output <> TRUE)
  getwordpos " "&$bot~user_command_line&" " $switchboard~pos " fed "
  if ($switchboard~pos > 0)
    setvar $switchboard~fedspace_output TRUE
  end
end

if ($switchboard~fedspace_output)
  setvar $switchboard~communication_starter "`"
  if ($switchboard~nodiscord)
    setvar $switchboard~msg_header_ss_1 $switchboard~communication_starter&$switchboard~discord_ignore&"Fedspace output - "
    setvar $switchboard~msg_header_ss_2 $switchboard~communication_starter&"*"&$switchboard~discord_ignore&"Fedspace output - * "
  else
    setvar $switchboard~msg_header_ss_1 $switchboard~communication_starter&"Fedspace output - "
    setvar $switchboard~msg_header_ss_2 $switchboard~communication_starter&"*Fedspace output - * "
  end
else
  setvar $switchboard~communication_starter "'"
  if ($switchboard~nodiscord)
    setvar $switchboard~msg_header_ss_1 $switchboard~communication_starter&$switchboard~discord_ignore&"["&$bot~mode&"] {"&$switchboard~bot_name&"} - "
    setvar $switchboard~msg_header_ss_2 $switchboard~communication_starter&"*"&$switchboard~discord_ignore&"["&$bot~mode&"] {"&$switchboard~bot_name&"} - * "
  else
    setvar $switchboard~msg_header_ss_1 $switchboard~communication_starter&"["&$bot~mode&"] {"&$switchboard~bot_name&"} - "
    setvar $switchboard~msg_header_ss_2 $switchboard~communication_starter&"*["&$bot~mode&"] {"&$switchboard~bot_name&"} - * "
  end
end
setvar $switchboard~msg_header_echo ANSI_9&"{"&ANSI_14&$switchboard~bot_name&ANSI_9&"} "&ANSI_15
if ($switchboard~message <> "")

  if ($switchboard~self_command > 0)
    setvar $switchboard~length 0
  else
    getlength $switchboard~bot_name $switchboard~length
  end
  setvar $switchboard~i 1
  setvar $switchboard~spacing ""
  getwordpos " "&$bot~user_command_line&" " $switchboard~isbroadcast " ss "
  getwordpos " "&$bot~user_command_line&" " $switchboard~issilent " silent "

  if ($switchboard~self_command <> 0)

    if (($bot~command <> "help") and ($bot~only_help <> TRUE))
      if ($switchboard~self_command > 1) or (($switchboard~self_command = 1) and (($bot~silent_running <> TRUE) and ($switchboard~issilent <= 0)))
        gosub :~switchboard~STRIPANSI
        if ($switchboard~helplist <> TRUE)
        end
      end
    end

    while ($switchboard~i <= $switchboard~length)
      setvar $switchboard~spacing $switchboard~spacing&" "
      add $switchboard~i 1
    end
    setvar $switchboard~new_message ""
    setvar $switchboard~message_line ""
    gosub :~switchboard~FORMAT_RAW_MESSAGE
  else
    gosub :~switchboard~FORMAT_RAW_MESSAGE
  end

  getwordpos " "&$switchboard~new_message&" " $switchboard~pos "*"
  getlength $switchboard~new_message $switchboard~length
  if ($switchboard~nodiscord)
    setvar $switchboard~new_message $switchboard~discord_ignore&$switchboard~new_message
    add $switchboard~length $switchboard~discord_ignore_length
  end

  if ($switchboard~self_command > 1)
    setvar $switchboard~self_command FALSE
  end
  if ($switchboard~pos < $switchboard~length)
    setvar $switchboard~multiple_lines TRUE
  else
    setvar $switchboard~multiple_lines FALSE
  end

  if ($switchboard~issilent > 0) or (($bot~silent_running = TRUE) and ($switchboard~self_command = TRUE)) or (((($switchboard~self_command = TRUE) and (($bot~command = "help") or ($bot~only_help = TRUE)))) and ($switchboard~isbroadcast <= 0))
    if ($bot~botisdeaf <> TRUE)
      echo "*"&$switchboard~msg_header_echo&$switchboard~new_message
      send #145
    else
      setvar $switchboard~window_content $switchboard~new_message
      replacetext $switchboard~window_content "*" "[][]"
      savevar $switchboard~window_content
    end
  elseif ($switchboard~multiple_lines = FALSE)
    setvar $switchboard~message $switchboard~new_message
    gosub :~switchboard~STRIPANSI
    send $switchboard~msg_header_ss_1&$switchboard~message
  else
    setvar $switchboard~message $switchboard~new_message
    gosub :~switchboard~STRIPANSI
    getlength $switchboard~message $switchboard~trim_length
    setvar $switchboard~trimming TRUE
    while (($switchboard~trim_length > 0) and ($switchboard~trimming = TRUE))
      cuttext $switchboard~message $switchboard~trim_char $switchboard~trim_length 1
      if ($switchboard~trim_char = " ")
        cuttext $switchboard~message $switchboard~message 1 ($switchboard~trim_length - 1)
        subtract $switchboard~trim_length 1
      else
        setvar $switchboard~trimming FALSE
      end
    end
    killtrigger switchboard~SWITCHBOARD_SS_DELAY
    killtrigger switchboard~SWITCHBOARD_SS_OPEN
    killtrigger switchboard~SWITCHBOARD_SS_SENT
    setdelaytrigger switchboard~SWITCHBOARD_SS_DELAY :~switchboard~SS_DONE 2000
    settextlinetrigger switchboard~SWITCHBOARD_SS_OPEN :~switchboard~SS_DONE "Comm-link open on sub-space band"
    settextlinetrigger switchboard~SWITCHBOARD_SS_SENT :~switchboard~SS_DONE "Message sent on sub-space channel"
    send $switchboard~msg_header_ss_2&$switchboard~message&"*"
    pause
    :switchboard~ss_done

    killtrigger switchboard~SWITCHBOARD_SS_DELAY
    killtrigger switchboard~SWITCHBOARD_SS_OPEN
    killtrigger switchboard~SWITCHBOARD_SS_SENT
  end
  setvar $switchboard~message ""
end
setvar $switchboard~helplist FALSE
return
:switchboard~format_raw_message

getwordpos " "&$switchboard~message&" " $switchboard~pos "*"

getlength $switchboard~message $switchboard~message_length

if ($switchboard~pos < $switchboard~message_length)
  setvar $switchboard~multiple_lines TRUE
else
  setvar $switchboard~multiple_lines FALSE
end
if (($bot~command <> "help") and ($bot~only_help <> TRUE))
  if ($switchboard~self_command = 0) or ($switchboard~self_command > 1) or (($switchboard~self_command = 1) and (($bot~silent_running <> TRUE) and ($switchboard~issilent <= 0)))

    setvar $switchboard~next_length 65
    setvar $switchboard~i 1
    setvar $switchboard~length 1
    while ($switchboard~i <= $switchboard~message_length)
      cuttext $switchboard~message $switchboard~character $switchboard~i 1
      if (($switchboard~character = " ") and ($switchboard~length >= $switchboard~next_length)) or (($switchboard~character = "*") and ($switchboard~length > 1))
        if ($switchboard~i < $switchboard~message_length)
          cuttext $switchboard~message $switchboard~first_half 1 ($switchboard~i - 1)
          cuttext $switchboard~message $switchboard~second_half ($switchboard~i + 1) 999999999

          if ($switchboard~nodiscord)
            setvar $switchboard~first_half $switchboard~first_half&"*"&$switchboard~discord_ignore
            add $switchboard~i $switchboard~discord_ignore_length
            add $switchboard~message_length $switchboard~discord_ignore_length
          else
            setvar $switchboard~first_half $switchboard~first_half&"* "
            add $switchboard~i 1
            add $switchboard~message_length 1
          end
          setvar $switchboard~message $switchboard~first_half&$switchboard~second_half
          setvar $switchboard~length 0
        end
      end
      add $switchboard~length 1
      add $switchboard~i 1
    end
  end
end
setvar $switchboard~new_message $switchboard~message
return
:switchboard~stripansi

striptext $switchboard~message ANSI_1
striptext $switchboard~message ANSI_2
striptext $switchboard~message ANSI_3
striptext $switchboard~message ANSI_4
striptext $switchboard~message ANSI_5
striptext $switchboard~message ANSI_6
striptext $switchboard~message ANSI_7
striptext $switchboard~message ANSI_8
striptext $switchboard~message ANSI_9
striptext $switchboard~message ANSI_10
striptext $switchboard~message ANSI_11
striptext $switchboard~message ANSI_12
striptext $switchboard~message ANSI_13
striptext $switchboard~message ANSI_14
striptext $switchboard~message ANSI_15
return

# WSST ship helpers
:ship~getshipstats
























































































































































send "c;"
settextlinetrigger ship~GETSHIPOFFENSE :~ship~SHIPOFFENSEODDS "Offensive Odds: "
settextlinetrigger ship~GETSHIPFIGHTERS :~ship~SHIPMAXFIGSPERATTACK " TransWarp Drive:   "
settextlinetrigger ship~GETSHIPMINES :~ship~SHIPMAXMINES " Mine Max:  "
settextlinetrigger ship~GETSHIPGENESIS :~ship~SHIPMAXGENESIS " Genesis Max:  "
settextlinetrigger ship~GETSHIPSHIELDS :~ship~SHIPMAXSHIELDS "Maximum Shields:"
settextlinetrigger ship~GETSHIPRANGE :~ship~SHIPTRANSPORTRANGE "Transport Range:"
pause
:ship~shipmaxshields

setvar $ship~shield_line CURRENTLINE
replacetext $ship~shield_line ":" "  "
replacetext $ship~shield_line "," ""
getword $ship~shield_line $ship~ship_shield_max 10
savevar $ship~ship_shield_max
pause
:ship~shipoffenseodds

getwordpos CURRENTANSILINE $ship~pos "[0;31m:[1;36m1"
if ($ship~pos > 0)
  gettext CURRENTANSILINE $ship~ship_offensive_odds "Offensive Odds[1;33m:[36m " "[0;31m:[1;36m1"
  striptext $ship~ship_offensive_odds "."
  striptext $ship~ship_offensive_odds " "
  gettext CURRENTANSILINE $ship~ship_fighters_max "Max Fighters[1;33m:[36m" "[0;32m Offensive Odds"
  striptext $ship~ship_fighters_max ","
  striptext $ship~ship_fighters_max " "
  savevar $ship~ship_fighters_max
  savevar $ship~ship_offensive_odds
else
  getwordpos CURRENTLINE $ship~pos "Offensive Odds:"
  if ($ship~pos > 0)
    gettext CURRENTLINE $ship~ship_offensive_odds "Offensive Odds:" ":1"
    striptext $ship~ship_offensive_odds "."
    striptext $ship~ship_offensive_odds " "
    gettext CURRENTLINE $ship~ship_fighters_max "Max Fighters:" "Offensive Odds:"
    striptext $ship~ship_fighters_max ","
    striptext $ship~ship_fighters_max " "
    savevar $ship~ship_fighters_max
    savevar $ship~ship_offensive_odds
  end
end
pause
:ship~shipmaxmines

gettext CURRENTLINE $ship~ship_mines_max "Mine Max:" "Beacon Max:"
striptext $ship~ship_mines_max " "
savevar $ship~ship_mines_max
pause
:ship~shipmaxgenesis

gettext CURRENTLINE $ship~ship_genesis_max "Genesis Max:" "Long Range Scan:"
striptext $ship~ship_genesis_max " "
savevar $ship~ship_genesis_max
pause
:ship~shipmaxfigsperattack

getwordpos CURRENTANSILINE $ship~pos "[0m[32m Max Figs Per Attack[1;33m:[36m"
if ($ship~pos > 0)
  gettext CURRENTANSILINE $ship~ship_max_attack "[0m[32m Max Figs Per Attack[1;33m:[36m" "[0;32mTransWarp"
  striptext $ship~ship_max_attack " "
else
  getwordpos CURRENTLINE $ship~pos "Max Figs Per Attack:"
  if ($ship~pos > 0)
    gettext CURRENTLINE $ship~ship_max_attack "Max Figs Per Attack:" "TransWarp Drive:"
    striptext $ship~ship_max_attack " "
  end
end
savevar $ship~ship_max_attack
pause
:ship~shiptransportrange

gettext CURRENTLINE $ship~ship_max_holds "Maximum Holds:" "Transport Range:"
striptext $ship~ship_max_holds " "
gettext CURRENTLINE $ship~ship_xport_range "Transport Range:" "Photon Missiles:"
striptext $ship~ship_xport_range " "
savevar $ship~ship_xport_range
send "q"
settexttrigger ship~WAITON45 :~ship~GETSHIPSTATS_RETURNPROMPT "Command [TL="
settexttrigger ship~WAITON45CITADEL :~ship~GETSHIPSTATS_RETURNPROMPT "Citadel command (?=help)"
pause
:ship~getshipstats_returnprompt

gosub :~wsstsafety~clear
return

# WSST move helpers
:move~move












settextlinetrigger move~1 :~move~GETSECTOR "Sector  : "
send "d"
pause
:move~getsector

getword CURRENTLINE $move~cursector 3

setvar $move~history[9] $move~history[8]
setvar $move~history[8] $move~history[7]
setvar $move~history[7] $move~history[6]
setvar $move~history[6] $move~history[5]
setvar $move~history[5] $move~history[4]
setvar $move~history[4] $move~history[3]
setvar $move~history[3] $move~history[2]
setvar $move~history[2] $move~history[1]
setvar $move~history[1] $move~cursector

if ($move~extrasendall = "")
  setvar $move~extrasendall 0
end

if ($move~confirmsector = 1)

  settextlinetrigger move~TOLLFIGS :~move~TOLLFIGS "You have to destroy the fighters or pay"
  settextlinetrigger move~FIGS :~move~FIGS "You have to destroy the fighters to remain"
  settexttrigger move~MINES :~move~MINEPROMPT "Mined Sector:"
  settexttrigger move~ARRIVED :~move~ARRIVED "Command [TL="
  pause
  :move~tollfigs

  setvar $move~paidtoll FALSE
  if ($move~attack = 3)

    send "py"
    setvar $move~paidtoll TRUE
  else

    send "a9999*"
  end
  pause
  :move~figs

  send "a9999*"
  pause
  :move~mineprompt

  send "*"
  pause
  :move~arrived

  killtrigger move~TOLLFIGS
  killtrigger move~FIGS
  killtrigger move~MINES
else
  waiton "Command [TL="
end

getsector $move~cursector $move~cursector
setvar $move~confirmsector 0
setvar $move~found 0
setvar $move~noscan 0

gosub $move~checksub

if ($move~found = 1)
  return
end

if (($move~scanholo = 2) and ($move~noscan < 2))
  setvar $move~scannedholo 1
  send "shsd"
  waiton "Relative Density Scan"
  waiton "Command [TL="
elseif ($move~noscan = 0)
  setvar $move~scannedholo 0
  send "sd"
  waiton "Relative Density Scan"
  waiton "Command [TL="
end

getsector $move~cursector $move~cursector
:move~assess

setvar $move~i 1
setvar $move~bestscore 1000
setvar $move~bestwarp 0
setvar $move~bestattack 0
setvar $move~willholo 0
:move~testwarp

if ($move~cursector.warp[$move~i] > 0)
  setvar $move~score 0
  setvar $move~safe 1

  getsector $move~cursector.warp[$move~i] $move~thissector

  if ($move~evasion <> 2)
    if ($move~scannedholo = 0)

      if (($move~thissector.density <> 0) and ($move~thissector.density <> 100))
        if (($move~thissector.density = 5) or ($move~thissector.density = 105))
          setvar $move~safe 2
        else
          setvar $move~safe 0
        end
      end
    end
    if ($move~scannedholo = 1)

      if ($move~thissector.anomoly = "YES")

        setvar $move~safe 0
      end
      if (($move~thissector.figs.owner <> "belong to your Corp") and (($move~thissector.figs.owner <> "yours") and ($move~thissector.figs.quantity > 0)))
        if ($move~evasion = 1)
          setvar $move~safe 0
        else

          setvar $move~safe 2

          if ($move~thissector.figs.quantity > 20)
            setvar $move~safe 0
          end
        end
      end
      if ($move~thissector.density > 0)
        setvar $move~density $move~thissector.density

        if ($move~thissector.figs.quantity > 0)
          setvar $move~x $move~thissector.figs.quantity
          multiply $move~x 5
          subtract $move~density $move~x
        end

        if ((($move~density <> 100) or ($move~thissector.port.exists = 0)) and ($move~density > 0))
          setvar $move~safe 0
        end
      end
    end
  end

  if (($move~safe = 2) and ($move~evasion = 1))
    add $move~score 500
  end

  if ($move~safe = 0)
    add $move~score 500
    setvar $move~willholo 1
  end

  setvar $move~x 1
  :move~checkhistory

  if ($move~x <= 10)
    if ($move~history[$move~x] = $move~cursector.warp[$move~i])
      setvar $move~m 10
      subtract $move~m $move~x
      multiply $move~m 10
      add $move~score $move~m
    end
    add $move~x 1
    goto :~move~CHECKHISTORY
  end

  if ($move~portpriority = 1)

    if (($move~scannedholo = 1) and ($move~thissector.port.exists = 1)) or (($move~scannedholo = 0) and ($move~thissector.density = 100))
      subtract $move~score 3
    end
  end

  if ($move~dedpriority = 1)

    if ($move~thissector.warps = 1)
      subtract $move~score 3
    end
  end

  getrnd $move~random 1 5
  add $move~score $move~random

  if ($move~score < $move~bestscore)
    setvar $move~bestscore $move~score
    setvar $move~bestwarp $move~cursector.warp[$move~i]
    setvar $move~bestsafe $move~safe
  end

  add $move~i 1
  goto :~move~TESTWARP
end

if ($move~bestscore > 400)
  setvar $move~willholo 1
end

if (($move~willholo = 1) and (($move~scannedholo = 0) and ($move~scanholo = 1)))
  send "sh"
  waitfor "Sector  : "
  waitfor "Command [TL="
  setvar $move~scannedholo 1
  goto :~move~ASSESS
end

if (($move~bestscore > 400) and ($move~evasion = 1))
  clientmessage "No safe options!"
  halt
end

setvar $move~figcount SECTOR.FIGS.QUANTITY[$move~cursector]

if (($move~paidtoll <> TRUE) and ($move~extrasend <> ""))
  if (($move~extrasendall = 1) and (($move~cursector > 10) and ($move~cursector <> STARDOCK)))
    send $move~extrasend
  elseif (($move~figcount <= 0) and (($move~cursector > 10) and (PORT.CLASS[$move~cursector] < 9)))
    send $move~extrasend
  end
end

if ((SECTORS > 5000) or ($move~bestwarp < 600))
  setvar $move~warpsuffix "*"
else
  setvar $move~warpsuffix "."
end

if (($move~bestsafe = 2) and ($move~attack = 1)) or ($move~attack = 2)
  send $move~bestwarp $move~warpsuffix "*na9999**"
else
  send $move~bestwarp $move~warpsuffix
  setvar $move~confirmsector 1
end
goto :~move~MOVE
:move~moveintosector



setvar $move~result ""
setvar $move~dropfigs TRUE
setvar $move~result $move~result&"m "&$move~moveintosector&"*"
if (($move~moveintosector > 10) and ($move~moveintosector <> $map~stardock))
  if ($player~fighters > $ship~ship_max_attack)
    setvar $move~result $move~result&"za"&$ship~ship_max_attack&"* * "
  else
    setvar $move~result $move~result&"za"&$player~fighters&"* * "
  end
end
if ($player~surroundfigs <= 0)
  setvar $player~surroundfigs 1
end
if (($move~moveintosector > 10) and ($move~moveintosector <> $map~stardock))
  if ($player~surroundfigs > 0)
    setvar $move~result $move~result&"f  z  "&$player~surroundfigs&"* z  c  d  *  "
  end
  if ($player~surroundlimp > 0)
    setvar $move~result $move~result&"  H  2  Z  "&$player~surroundlimp&"*  Z C  *  "
  end
  if ($player~surroundmine > 0)
    setvar $move~result $move~result&"  H  1  Z  "&$player~surroundmine&"*  Z C  *  "
  end
end
send $move~result
setvar $player~current_sector $move~moveintosector
return
:move~mow




loadvar $player~fighter_deploy_type
loadvar $player~surroundfigs
loadvar $player~surroundlimp
loadvar $player~surroundmine
setvar $move~success FALSE

gosub :~player~quikstats
gosub :~ship~getshipstats
setvar $player~startinglocation $player~current_prompt
if ($player~startinglocation = "Command")
  setvar $player~ondock 0
end



if ($player~startinglocation = "Citadel")
  send "q q "
elseif ($player~startinglocation = "Planet")
  send "q "
elseif ($player~startinglocation = "<StarDock>")
  send "q "
elseif ($player~startinglocation <> "Command")
  setvar $switchboard~message "Bad starting prompt, cannot mow!*"
  gosub :~switchboard~switchboard
  return
end







if ($ship~ship_max_attack <= 0)
  setvar $ship~ship_max_attack 99991111
end

isnumber $move~number $move~target
if ($move~number <> 1)
  setvar $switchboard~message "Sector entered is not a number, cannot mow!*"
  gosub :~switchboard~switchboard
  return
end
if (($move~target <= 0) or ($move~target > SECTORS))
  setvar $switchboard~message "Sector entered is not valid, cannot mow!*"
  gosub :~switchboard~switchboard
  return
end
if ($ship~ship_max_attack > $player~fighters)
  setvar $ship~ship_max_attack 9999
end

gosub :~player~getcourse
gosub :~player~quikstats
setvar $player~starting_point $player~current_sector
setvar $player~destination $move~target
gosub :~player~getcourse
setvar $move~j 2
setvar $move~macro "q q q * "

while ($move~j <= $player~courselength)
  subtract $player~turns $move~tpw
  setvar $move~macro $move~macro&"m  "&$player~course[$move~j]&"*   "
  if (($player~course[$move~j] > 10) and ($player~course[$move~j] <> $map~stardock))
    setvar $move~macro $move~macro&"za  "&$ship~ship_max_attack&"* *  "
  end
  if (($player~course[$move~j] > 10) and (($player~course[$move~j] <> $map~stardock) and ($move~j > 1)))
    if (($player~surroundfigs > 0) and ($player~fighters > 50))
      setvar $move~macro $move~macro&"f "&$player~surroundfigs&" * c d "
      setvar $player~target $player~course[$move~j]
      gosub :~player~addfigtodata
    end
    if (($player~surroundmine > 0) and ($player~armids > 0))
      setvar $move~macro $move~macro&"  H  1  Z  "&$player~surroundmine&"*  Z C  *  "
      setvar $player~target $player~course[$move~j]
    end

    if (($player~surroundlimp > 0) and ($player~limpets > 0))
      setvar $move~macro $move~macro&"  H  2  Z  "&$player~surroundlimp&"*  Z C  *  "
      setvar $player~target $player~course[$move~j]
    end
  end

  if (($move~called = FALSE) and (($move~saveme = TRUE) and ($move~j >= ($player~courselength - 2))))
    setvar $move~macro $move~macro&"'"&$move~msec&"=saveme*  "
    setvar $move~called TRUE
  end
  add $move~j 1
end

send $move~macro

gosub :~wsstsafety~clear
gosub :~player~quikstats

if ($player~current_prompt = "Planet")
  send "m * * * c s* "
end

if (($player~current_prompt = "<StarDock>") or ($player~current_prompt = "<Hardware"))
  setvar $switchboard~message "Safely on Stardock*"
  gosub :~switchboard~switchboard
  setvar $move~success TRUE
end

if ($player~current_sector <> $move~target)
  setvar $switchboard~message "Mow did not reach destination!*"
  gosub :~switchboard~switchboard
  return
end
setvar $switchboard~message "Mow completed.*"
gosub :~switchboard~switchboard
setvar $move~success TRUE


return
:move~twarp



setvar $player~twarpsuccess FALSE
setvar $player~original 9999999
setvar $player~target 0

while ($player~current_sector = $player~warpto)
  setvar $player~msg "Already in that sector!"
  goto :~move~TWARPDONE
end
if (($player~warpto <= 0) or ($player~warpto > SECTORS))
  setvar $player~msg "Destination sector is out of range!"
  goto :~move~TWARPDONE
end
if ($player~twarp_type = "No")
  setvar $player~msg "No T-warp drive on this ship!"
  goto :~move~TWARPDONE
end
if (($player~photons > 0) and ($player~override <> TRUE))
  setvar $switchboard~message "You can't twarp with photons without override!*"
  gosub :~switchboard~switchboard
  setvar $player~msg "You can't twarp with photons without override!"
  goto :~move~TWARPDONE
end
loadvar $ship~ship_max_attack
if ($ship~ship_max_attack = 0)
  setvar $ship~ship_max_attack 9999
end
if (($player~fighters > 0) and ($player~fighters < $ship~ship_max_attack))
  setvar $ship~ship_max_attack $player~fighters
end
getdistance $move~dist $player~current_sector $player~warpto
if ($move~dist = 1)
  setvar $move~moveintosector $player~warpto
  gosub :~move~moveintosector
  gosub :~player~quikstats
  if ($player~current_sector = $player~warpto)
    setvar $player~msg "Adjacent warp completed."
    setvar $player~twarpsuccess TRUE
  else
    setvar $player~msg "Adjacent warp did not reach destination."
  end
  goto :~move~TWARPDONE
elseif ($move~dist <= 0)
  setvar $player~msg "No known route to destination."
  goto :~move~TWARPDONE
end

setvar $player~weareadjdock FALSE
if (($player~warpto = $map~stardock) or ($player~warpto <= 10))
  setvar $player~target $player~warpto
  setvar $player~a 1
  setvar $player~start_sector $player~current_sector
  while ($player~a <= SECTOR.WARPCOUNT[$player~start_sector])
    setvar $player~adj_start SECTOR.WARPS[$player~start_sector][$player~a]
    if ($player~adj_start = $player~target)
      setvar $player~weareadjdock TRUE
    end
    add $player~a 1
  end
end
setvar $player~red_adj 0
if (($player~alignment < 1000) and ((($player~weareadjdock = FALSE) and (($player~warpto = $map~stardock) or ($player~warpto <= 10)))))
  setvar $player~target $player~warpto
  gosub :~move~FINDJUMPSECTOR
  if ($player~red_adj <> 0)
    setvar $player~original $player~warpto
    setvar $player~warpto $player~red_adj
  else
    waitfor "Command [TL="
    setvar $player~msg "Cannot Find Jump Sector Adjacent Sector "&$player~target&"."
    goto :~move~TWARPDONE
  end
end
gosub :~player~currentprompt
gosub :~move~KILLTWARPTRIGGERS
settexttrigger move~THERE :~move~ADJ_WARP "You are already in that sector!"
settextlinetrigger move~ADJ_WARP :~move~ADJ_WARP "Sector  : "&$player~warpto&" "
settexttrigger move~LOCKING :~move~LOCKING "Do you want to engage the TransWarp drive?"
settexttrigger move~IGD :~move~TWARPIGD "An Interdictor Generator in this sector holds you fast!"
settexttrigger move~NOTURNS :~move~TWARPPHOTONED "Your ship was hit by a Photon and has been disabled"
settexttrigger move~NOROUTE :~move~TWARPNOROUTE "Do you really want to warp there? (Y/N)"
settextlinetrigger move~NO_FUEL :~move~TWARPNOFUEL "You do not have enough Fuel Ore"
settexttrigger move~AUTOPILOT :~move~TWARPAUTOPILOT "Engage the Autopilot?"

if ($player~red_adj <> 0)
  send "* mz" $player~warpto "*"
else
  if ($player~ondock = 1)

    send "q q * mz" $player~warpto "*"
    setvar $player~ondock 0
  elseif ($player~current_prompt = "Citadel")

    send "q t*t1* q q * mz" $player~warpto "*"
  elseif ($player~current_prompt = "Planet")

    send "t*t1* q q * mz" $player~warpto "*"
  else
    if ($player~fasttwarp)
      send "mz" $player~warpto "*"
    else
      send "* mz" $player~warpto "*"
    end
  end
end
pause
:move~adj_warp

gosub :~move~KILLTWARPTRIGGERS
send "z*"
goto :~move~TWARP_ADJ
:move~locking

gosub :~move~KILLTWARPTRIGGERS
send "y"
settextlinetrigger move~TWARP_LOCK :~move~TWARP_LOCK "TransWarp Locked"
settextlinetrigger move~NO_TWRP_LOCK :~move~NO_TWARP_LOCK "No locating beam found"
settextlinetrigger move~TWARP_ADJ :~move~TWARP_ADJ "<Set NavPoint>"
settextlinetrigger move~NO_FUEL :~move~TWARPNOFUEL "You do not have enough Fuel Ore"
settexttrigger move~AUTOPILOT :~move~TWARPAUTOPILOT "Engage the Autopilot?"
pause
:move~twarpnofuel

gosub :~move~KILLTWARPTRIGGERS
setvar $player~msg "Not enough fuel for T-warp."
goto :~move~TWARPDONE
:move~twarp_adj

gosub :~move~KILLTWARPTRIGGERS
send "za  "&$ship~ship_max_attack&"* * r * "
setvar $player~msg "That sector is next door, just plain warping."
setvar $player~twarpsuccess TRUE
goto :~move~TWARPDONE
:move~twarpnoroute

gosub :~move~KILLTWARPTRIGGERS
send "n* z* "
setvar $player~msg "No route available to that sector!"
goto :~move~TWARPDONE
:move~twarpautopilot

gosub :~move~KILLTWARPTRIGGERS
send "n"
setvar $player~msg "AutoPilot refused during T-warp."
goto :~move~TWARPDONE
:move~no_twarp_lock

gosub :~move~KILLTWARPTRIGGERS
send "n* z* "
setvar $player~target $player~warpto
setsectorparameter $player~target "FIGSEC" FALSE
setvar $player~msg "No fighters at T-warp point!"
goto :~move~TWARPDONE
:move~twarpigd

gosub :~move~KILLTWARPTRIGGERS
setvar $player~msg "My ship is being held by Interdictor!"
goto :~move~TWARPDONE
:move~twarpphotoned

gosub :~move~KILLTWARPTRIGGERS
setvar $player~msg "I have been photoned and can not T-warp!"
goto :~move~TWARPDONE
:move~twarp_lock

gosub :~move~KILLTWARPTRIGGERS
setvar $player~target $player~warpto
setsectorparameter $player~target "FIGSEC" TRUE
send "y   *     "
setvar $player~msg "T-warp completed."
setvar $player~twarpsuccess TRUE
:move~twarpdone

if (($player~twarpsuccess = TRUE) and (($player~original = $map~stardock) or ($player~original <= 10)))
  send "* m "&$player~original&"*  za"&$ship~ship_max_attack&"* * "
end
if ($player~twarpsuccess = TRUE)
  setvar $player~current_sector $player~warpto
end
return
:move~killtwarptriggers

killtrigger move~THERE
killtrigger move~ADJ_WARP
killtrigger move~LOCKING
killtrigger move~IGD
killtrigger move~NOTURNS
killtrigger move~NOROUTE
killtrigger move~AUTOPILOT
killtrigger move~TWARP_LOCK
killtrigger move~NO_TWRP_LOCK
killtrigger move~TWARP_ADJ
killtrigger move~NO_FUEL
return
:move~bwarp



setvar $player~bwarpsuccess FALSE

send "b"
settexttrigger move~NOBWARP :~move~NOBWARP "Would you like to place a subspace order for one? "
settexttrigger move~YESBWARP :~move~YESBWARP "Beam to what sector? (U="
settexttrigger move~IGBWARP :~move~BWARPPHOTONED "Your ship was hit by a Photon and has been disabled"
pause
:move~nobwarp

gosub :~move~KILLBWARPTRIGGERS
send "*"
setvar $player~msg "No Bwarp installed on this planet*"

return
:move~yesbwarp

gosub :~move~KILLBWARPTRIGGERS
send $player~warpto&"*"
settexttrigger move~BWARP_LOCK :~move~BWARP_NO_RANGE "This planetary transporter does not have the range."
settexttrigger move~NO_BWRP_LOCK :~move~NO_BWARP_LOCK "Do you want to make this transport blind?"
settexttrigger move~BWARP_READY :~move~BWARP_LOCK "All Systems Ready, shall we engage?"
settexttrigger move~BWARP_AVOID :~move~BWARP_AVOID "Do you really want to transport there?"
settextlinetrigger move~NO_BWARPFUEL :~move~BWARPNOFUEL "This planet does not have enough Fuel Ore to transport you."
pause
:move~bwarp_no_range

gosub :~move~KILLBWARPTRIGGERS
setvar $player~msg "Not enough range on this planet's transporter.*"

return
:move~no_bwarp_lock

gosub :~move~KILLBWARPTRIGGERS
send "* "
setvar $player~target $player~warpto
setsectorparameter $player~target "FIGSEC" FALSE
setvar $player~msg "No fighter down at that destination, aborting*"

return
:move~bwarp_avoid

gosub :~move~KILLBWARPTRIGGERS
send "* "
setvar $player~target $player~warpto

setvar $player~msg "Sector is avoided, aborting*"

return
:move~bwarp_lock

gosub :~move~KILLBWARPTRIGGERS
send "y     * "
setvar $player~target $player~warpto
setsectorparameter $player~target "FIGSEC" TRUE


setvar $player~bwarpsuccess TRUE
return
:move~bwarpnofuel

gosub :~move~KILLBWARPTRIGGERS
setvar $player~msg "Not enough fuel on the planet to make the transport!*"

return
:move~bwarpphotoned

gosub :~move~KILLBWARPTRIGGERS
setvar $player~msg "I have been photoned and can not B-warp!*"

return
:move~killbwarptriggers

killtrigger move~YESBWARP
killtrigger move~IGBWARP
killtrigger move~NOBWARP
killtrigger move~BWARP_LOCK
killtrigger move~NO_BWRP_LOCK
killtrigger move~BWARP_READY
killtrigger move~NO_BWARPFUEL
return
:move~findjumpsector



setvar $player~red_adj 0
if ($player~startinglocation = "Citadel")
  send "qt*t1*q* "
else
  send "qq* "
end

setvar $player~k 1
while (SECTOR.BACKDOORS[$player~target][$player~k] > 0)
  setvar $player~red_adj SECTOR.BACKDOORS[$player~target][$player~k]

  if (($player~red_adj > 11) and (((SECTOR.FIGS.QUANTITY[$player~red_adj] > 0) and ((SECTOR.FIGS.OWNER[$player~red_adj] = "belong to your Corp") or (SECTOR.FIGS.OWNER[$player~red_adj] = "yours")))))
    gosub :~move~TEST_RED_SECTOR
    if ($player~foundsector = TRUE)
      goto :~move~SECTORLOCKED
    end
  end
  add $player~k 1
end

setvar $player~i 1
while (SECTOR.WARPSIN[$player~target][$player~i] > 0)
  setvar $player~red_adj SECTOR.WARPSIN[$player~target][$player~i]
  gosub :~move~TEST_RED_SECTOR
  if ($player~foundsector = TRUE)
    goto :~move~SECTORLOCKED
  end
  add $player~i 1
end
:move~noadjsfound

setvar $player~red_adj 0
return
:move~sectorlocked

if ($player~target = $map~stardock)
  setvar $map~backdoor $player~red_adj
  savevar $map~backdoor
end
return
:move~test_red_sector




setvar $player~foundsector FALSE
send "m "&$player~red_adj&"* y"
settexttrigger move~TWARPBLIND :~move~TWARPBLIND "Do you want to make this jump blind? "
settexttrigger move~TWARPLOCKED :~move~TWARPLOCKED "All Systems Ready, shall we engage? "
settextlinetrigger move~TWARPVOIDED :~move~TWARPVOIDED "Danger Warning Overridden"
settextlinetrigger move~TWARPADJ :~move~TWARPADJ "<Set NavPoint>"
settexttrigger move~TWARPAUTOPILOT :~move~TWARPFINDAUTOPILOT "Engage the Autopilot?"
pause
:move~twarpadj

gosub :~move~KILLFINDJUMPSECTORS
send " * "
waitfor "Command [TL="
return
:move~twarpvoided

gosub :~move~KILLFINDJUMPSECTORS
send " N N "
waitfor "Command [TL="
return
:move~twarplocked

gosub :~move~KILLFINDJUMPSECTORS
send " * "
waitfor "Command [TL="
setvar $player~foundsector TRUE
return
:move~twarpblind

gosub :~move~KILLFINDJUMPSECTORS
send " N "
waitfor "Command [TL="
return
:move~twarpfindautopilot

gosub :~move~KILLFINDJUMPSECTORS
send " N "
waitfor "Command [TL="
return
:move~killfindjumpsectors

killtrigger move~TWARPBLIND
killtrigger move~TWARPLOCKED
killtrigger move~TWARPVOIDED
killtrigger move~TWARPADJ
killtrigger move~TWARPAUTOPILOT
return

# WSST loadvars helpers
:loadvars~loadvars


loadvar $bot~bot_turn_limit
loadvar $bot~botisdeaf
loadvar $bot~command
loadvar $bot~command_typed
loadvar $bot~command_caller
loadvar $bot~folder
loadvar $bot~letter
loadvar $bot~mode
loadvar $bot~mombot_directory
loadvar $bot~mombot_config_file
loadvar $bot~parm1
loadvar $bot~parm2
loadvar $bot~parm3
loadvar $bot~parm4
loadvar $bot~parm5
loadvar $bot~parm6
loadvar $bot~parm7
loadvar $bot~parm8
loadvar $bot~password
loadvar $bot~silent_running
loadvar $bot~user_command_line
loadvar $game~port_max
loadvar $game~photon_duration
loadvar $game~goldenabled
loadvar $game~mbbs
loadvar $game~port_max
loadvar $game~ptradesetting
loadvar $game~rob_factor
loadvar $game~production_ra
loadvar $map~stardock
loadvar $map~rylos
loadvar $map~alpha_centauri
loadvar $map~home_sector
loadvar $map~backdoor
loadvar $player~fighter_deploy_type
loadvar $planet~planet
loadvar $planet~planet_file
loadvar $player~dropoffensive
loadvar $player~droptoll
loadvar $player~override
loadvar $player~surroundfigs
loadvar $player~surroundlimp
loadvar $player~surroundmine
loadvar $player~unlimitedgame
loadvar $ship~cap_file
loadvar $switchboard~bot_name
setvar $bot~bot_name $switchboard~bot_name
loadvar $switchboard~self_command
gosub :~loadvars~NORMALIZE_DEPLOY_PREFERENCES
return
:loadvars~normalize_deploy_preferences



if ($player~dropoffensive = TRUE)
  setvar $player~dropoffensive TRUE
  setvar $player~droptoll FALSE
  setvar $player~fighter_deploy_type "o"
elseif ($player~droptoll = TRUE)
  setvar $player~dropoffensive FALSE
  setvar $player~droptoll TRUE
  setvar $player~fighter_deploy_type "t"
else
  lowercase $player~fighter_deploy_type
  if ($player~fighter_deploy_type = "o")
    setvar $player~dropoffensive TRUE
    setvar $player~droptoll FALSE
    setvar $player~fighter_deploy_type "o"
  elseif ($player~fighter_deploy_type = "t")
    setvar $player~dropoffensive FALSE
    setvar $player~droptoll TRUE
    setvar $player~fighter_deploy_type "t"
  else
    setvar $player~dropoffensive FALSE
    setvar $player~droptoll FALSE
    setvar $player~fighter_deploy_type "d"
  end
end
savevar $player~dropoffensive
savevar $player~droptoll
savevar $player~fighter_deploy_type
return

# WSST help helpers
:help~initialize


setarray $help~help 60
setvar $help~help 60
setvar $help~tab "     "
return
:help~helpfile
:help~help_file



loadvar $bot~mombot_directory
loadvar $bot~command
loadvar $bot~parm1
loadvar $bot~user_command_line
setvar $help~help_file "scripts\"&$bot~mombot_directory&"\help\"&$bot~command&".txt"
fileexists $help~doeshelpfileexist $help~help_file
setvar $bot~only_help FALSE
if (($bot~parm1 = "help") or ($bot~parm1 = "?"))
  setvar $bot~only_help TRUE
end
savevar $bot~only_help
if ($help~doeshelpfileexist)
  setvar $help~i 1
  read $help~help_file $help~help_line ($help~i + 4)
  while ($help~help_line <> "EOF")
    striptext $help~help[$help~i] #13
    striptext $help~help[$help~i] "`"
    striptext $help~help[$help~i] "'"
    replacetext $help~help[$help~i] "=" "-"
    if ($help~help[$help~i] <> $help~help_line)
      goto :~help~WRITE_NEW_HELP_FILE
    end
    add $help~i 1
    read $help~help_file $help~help_line ($help~i + 4)
  end
  if (($help~help[($help~i + 1)] <> 0) or ($help~help[($help~i + 2)] <> 0))
    goto :~help~WRITE_NEW_HELP_FILE
  end
  if ($bot~only_help = TRUE)
    gosub :~help~DISPLAYHELP
    halt
  end
  return
end
goto :~help~WRITE_NEW_HELP_FILE
:help~write_new_help_file

loadvar $bot~command
delete $help~help_file
setvar $help~i 1
getlength $bot~command $help~length
setvar $help~spaces "                                            "
setvar $help~stars "---------------------------------------------"
setvar $help~pos $help~length
cuttext $help~stars $help~border 1 $help~pos
setvar $help~pos ((50 - ($help~length + 10)) / 2)
cuttext $help~spaces $help~center 1 $help~pos
write $help~help_file "                     "
write $help~help_file "   "
write $help~help_file $help~center&"<<<< "&$bot~command&" >>>>"
write $help~help_file "   "
while ($help~i <= $help~help)
  striptext $help~help[$help~i] #13
  striptext $help~help[$help~i] "`"
  striptext $help~help[$help~i] "'"
  replacetext $help~help[$help~i] "=" "-"
  if ($help~help[$help~i] = 0)
    goto :~help~DONE_HELP_FILE
  end
  write $help~help_file $help~help[$help~i]
  add $help~i 1
end
:help~done_help_file

setvar $switchboard~message "Writing text file for "&$bot~command&" in help directory.*"
gosub :~switchboard~switchboard

if ($bot~only_help = TRUE)
  gosub :~help~DISPLAYHELP
  halt
end
return
:help~displayhelp

loadvar $switchboard~self_command
loadvar $switchboard~bot_name
loadvar $bot~silent_running
setvar $help~i 1
setvar $help~helpoutput ""
setvar $help~isdone FALSE
while (($help~i <= $help~help) and ($help~isdone <> TRUE))
  if ($help~help[$help~i] <> 0)
    striptext $help~help[$help~i] #13
    striptext $help~help[$help~i] "`"
    striptext $help~help[$help~i] "'"
    replacetext $help~help[$help~i] "=" "-"
    setvar $help~temp $help~help[$help~i]
    getlength $help~temp $help~length
    setvar $help~istoolong FALSE
    setvar $help~next_line ""
    setvar $help~max_length 65
    if (($switchboard~self_command = TRUE) or ($bot~silent_running = TRUE))
      setvar $help~line $help~help[$help~i]
      gosub :~help~FORMATHELPLINE
      setvar $help~help[$help~i] $help~line
      setvar $help~next_line_test $help~next_line
      striptext $help~next_line_test " "
      if ($help~next_line_test <> "")
        setvar $help~line $help~next_line
        gosub :~help~FORMATHELPLINE
        setvar $help~next_line $help~line
      end
    else
      while ($help~length > $help~max_length)
        setvar $help~istoolong TRUE
        cuttext $help~temp $help~next_line ($help~max_length + 1) ($help~length - $help~max_length)
        cuttext $help~temp $help~help[$help~i] 1 $help~max_length
        getlength $help~next_line $help~length
      end
    end
    setvar $help~helpoutput $help~helpoutput&$help~help[$help~i]&"  *"
    setvar $help~next_line_test $help~next_line
    striptext $help~next_line_test " "
    if ($help~next_line_test <> "")
      setvar $help~helpoutput $help~helpoutput&""&$help~next_line&"  *"
    end
    if ($help~length <= 1)
    end

  else
    setvar $help~isdone TRUE
  end
  add $help~i 1
end

if (($switchboard~self_command = TRUE) or ($bot~silent_running = TRUE))
  setvar $help~helpoutput "  *"&ANSI_14&"-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-*  *"&ANSI_15&$help~helpoutput&ANSI_14&"  *     *-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-*"&ANSI_15
  setvar $switchboard~message $help~helpoutput
  gosub :~switchboard~switchboard
else
  setvar $help~helpoutput "  *"&"-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-*"&$help~helpoutput&"  *     *-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-*"
  send "'*{"&$switchboard~bot_name&"} - *"&$help~helpoutput&"*"
end
return
:help~formathelpline

replacetext $help~line "[" ANSI_2&"["&ANSI_6
replacetext $help~line "]" ANSI_2&"]"&ANSI_13
replacetext $help~line "-" ANSI_7&"-"&ANSI_13
replacetext $help~line "<<<<" ANSI_14&"<"&ANSI_7&"<"&ANSI_14&"<"&ANSI_7&"<"&ANSI_15
replacetext $help~line ">>>>" ANSI_7&">"&ANSI_14&">"&ANSI_7&">"&ANSI_14&">"
replacetext $help~line "{" ANSI_2&"{"&ANSI_6
replacetext $help~line "}" ANSI_2&"}"&ANSI_13
replacetext $help~line "Options:" ANSI_6&"Options"&ANSI_2&":"&ANSI_13
setvar $help~line ANSI_13&$help~line&ANSI_15
return

# WSST haggle helpers
:haggle~configurenativehaggle
























































































































































































































































setvar $haggle~restoreautohagglestate 0
if ($haggle~nativehagglemode = TRUE)
  if (HAGGLE = FALSE)
    autohaggle "ON"
    setvar $haggle~restoreautohagglestate 2
  end
else
  if (HAGGLE)
    autohaggle "OFF"
    setvar $haggle~restoreautohagglestate 1
  end
end
return
:haggle~restoreautohaggle



if ($haggle~restoreautohagglestate = 1)
  autohaggle "ON"
else
  if ($haggle~restoreautohagglestate = 2)
    autohaggle "OFF"
  end
end
setvar $haggle~restoreautohagglestate 0
return

# WSST wsstsafety helpers
:wsstsafety~arm
killtrigger wsstsafety~wsst_disconnected
killtrigger wsstsafety~wsst_pod_fled
killtrigger wsstsafety~wsst_pod_rush
killtrigger wsstsafety~wsst_ship_destroyed
killtrigger wsstsafety~wsst_dead
killtrigger wsstsafety~wsst_died
seteventtrigger wsstsafety~wsst_disconnected :~wsstsafety~disconnected "CONNECTION LOST"
setslinetrigger wsstsafety~wsst_pod_fled :~wsstsafety~abort "You fled in your Escape Pod to sector "
setslinetrigger wsstsafety~wsst_pod_rush :~wsstsafety~abort "You rush to an escape pod"
setslinetrigger wsstsafety~wsst_ship_destroyed :~wsstsafety~abort "Your ship has been destroyed"
setslinetrigger wsstsafety~wsst_dead :~wsstsafety~abort "You will have to start over from scratch!"
setslinetrigger wsstsafety~wsst_died :~wsstsafety~abort "You Have Died..."
if ($wsst_resuming)
  killtrigger wsst_recovery_timeout
  setdelaytrigger wsst_recovery_timeout :~wsstsafety~resumefailed 30000
end
return

:wsstsafety~clear
# WSST's private helpers must not clear its emergency guards permanently.
killalltriggers
gosub :~wsstsafety~arm
return

:wsstsafety~checkstats
setvar $wsstsafety~shiptype $player~ship_type
lowercase $wsstsafety~shiptype
getwordpos $wsstsafety~shiptype $wsstsafety~escape "escape"
getwordpos $wsstsafety~shiptype $wsstsafety~escpod "escpod"
if (($wsstsafety~escape > 0) or ($wsstsafety~escpod > 0))
	goto :~wsstsafety~abort
end
return

:wsstsafety~abort
killalltriggers
setvar $bot~mode "General"
savevar $bot~mode
# Do not send a radio message or recovery macro into an unknown prompt.
echo ANSI_12 "*WSST stopped: ship destroyed or escape pod detected; no further commands sent.*"
halt

:wsstsafety~disconnected
if ($wsst_resume_ready <> TRUE)
  setvar $wsstsafety~stopreason "WSST stopped on disconnect during setup. Restart after relog."
  goto :~wsstsafety~stoplocal
end
setvar $wsst_resuming FALSE
gosub :~wsstsafety~clear
echo ANSI_14 "*[WSST] Disconnected; waiting for relog.*"
setdelaytrigger wsst_wait_relog :~wsstsafety~waitrelog 3000
pause

:wsstsafety~waitrelog
if (CONNECTED <> TRUE)
  setdelaytrigger wsst_wait_relog :~wsstsafety~waitrelog 3000
  pause
end
listactivescripts $wsst_scripts
setvar $wsst_script_i 1
while ($wsst_script_i <= $wsst_scripts)
  setvar $wsst_script_name $wsst_scripts[$wsst_script_i]
  lowercase $wsst_script_name
  getwordpos $wsst_script_name $wsst_relog_pos "relog.cts"
  if ($wsst_relog_pos > 0)
    setdelaytrigger wsst_wait_relog :~wsstsafety~waitrelog 500
    pause
  end
  add $wsst_script_i 1
end
setvar $wsst_resuming TRUE
gosub :~wsstsafety~arm
setvar $wsst_prompt_exits 0

:wsstsafety~probeprompt
settexttrigger wsst_probe :~wsstsafety~gotprompt #145&#8
send #145
pause

:wsstsafety~gotprompt
gosub :~player~parse_current_prompt_line
if ((($player~current_prompt = "Citadel") or ($player~current_prompt = "Planet")) and ($wsst_prompt_exits < 2))
  add $wsst_prompt_exits 1
  send "q"
  goto :~wsstsafety~probeprompt
end
if ($player~current_prompt <> "Command")
  goto :~wsstsafety~resumefailed
end

# Rebuild both ship snapshots; local state is speculative after a batched send.
setvar $wsst_resume_guard TRUE
getsectorparameter 1 "LRA" $wsst_resume_lra
if ($wsst_resume_lra <= 0)
  setvar $wsst_resume_lra $LASTSTEALROBSECTOR
end
if ($wsst_pending_steal > 0)
  # An unobserved result is not a confirmed bust. Skip this port for this run.
  setvar $wsst_unconfirmed_steals[$wsst_pending_steal] TRUE
end
setvar $wsst_resume_expected 0
setvar $wsst_resume_expected_sector 0
gosub :WSSTRESUMESHIP
setvar $FINDSHIPFORTRANSPORT TRUE
gosub :FINDSHIP
if ($INSHIP1)
  setvar $SHIP2SECTOR $FOUND2
  setvar $wsst_resume_expected $WSST_SHIP2
else
  setvar $SHIP1SECTOR $FOUND1
  setvar $wsst_resume_expected $WSST_SHIP1
end
if (($DESTINATION <= 0) or ($DESTINATION > SECTORS) or ($DIST1 < 0) or ($DIST1 > $TRANSPORTRANGE))
  goto :~wsstsafety~resumefailed
end
setvar $wsst_resume_expected_sector $DESTINATION
gosub :TRANSPORT
gosub :WSSTRESUMESHIP
if ($SHIP1SECTOR = $SHIP2SECTOR)
  setvar $SHIP2NEEDSPORT TRUE
end
setvar $wsst_resuming FALSE
gosub :~wsstsafety~clear
echo ANSI_14 "*[WSST] Relog complete; resuming with verified ships and cargo.*"
goto :WSST

:WSSTRESUMESHIP
gosub :WSSTRESUMESTATS
setvar $TESTSECTOR $player~current_sector
getsectorparameter $TESTSECTOR "BUSTED" $ISBUSTED
setvar $PORTINFOVALID FALSE
if ($ISBUSTED <> TRUE)
  gosub :GETSSTPORTINFO
end
if ($player~ship_number = $WSST_SHIP1)
  setvar $INSHIP1 TRUE
  setvar $SHIP1SECTOR $player~current_sector
  setvar $SHIP1TOTALHOLDS $player~total_holds
  setvar $SHIP1EQUIPMENT $player~equipment_holds
  setvar $SHIP1NEEDSPORT ($PORTINFOVALID <> TRUE)
else
  setvar $INSHIP1 FALSE
  setvar $SHIP2SECTOR $player~current_sector
  setvar $SHIP2TOTALHOLDS $player~total_holds
  setvar $SHIP2EQUIPMENT $player~equipment_holds
  setvar $SHIP2NEEDSPORT ($PORTINFOVALID <> TRUE)
end
return

:WSSTRESUMESTATS
gosub :~player~quikstats
if (($player~current_prompt <> "Command") or ($player~current_sector < 1) or ($player~current_sector > SECTORS) or ($player~total_holds <= 0))
  goto :~wsstsafety~resumefailed
end
if (($player~ship_number <> $WSST_SHIP1) and ($player~ship_number <> $WSST_SHIP2))
  goto :~wsstsafety~resumefailed
end
if (($wsst_resume_expected > 0) and (($player~ship_number <> $wsst_resume_expected) or ($player~current_sector <> $wsst_resume_expected_sector)))
  goto :~wsstsafety~resumefailed
end
if (($player~ore_holds > 0) or ($player~organic_holds > 0) or ($player~colonist_holds > 0))
  setvar $wsstsafety~stopreason "WSST could not resume: a ship still has non-equipment cargo. Nothing was jettisoned."
  goto :~wsstsafety~stoplocal
end
return

:wsstsafety~resumefailed
setvar $wsstsafety~stopreason "WSST could not safely resume after relog. Verify the Command prompt, active ships, cargo and transport range before restarting."
:wsstsafety~stoplocal
killalltriggers
gosub :~haggle~restoreautohaggle
setvar $bot~mode "General"
savevar $bot~mode
echo ANSI_12 "*" $wsstsafety~stopreason "*"
halt

:wsstsafety~checkplanets
setvar $CONTAINSSHIELDEDPLANET FALSE
setvar $wsstsafety~visible_shields 0
setvar $wsstsafety~planet_i 1
while ($wsstsafety~planet_i <= SECTOR.PLANETCOUNT[$wsstsafety~planetsector])
  getword SECTOR.PLANETS[$wsstsafety~planetsector][$wsstsafety~planet_i] $wsstsafety~planet_marker 1
  if ($wsstsafety~planet_marker = "<<<<")
    add $wsstsafety~visible_shields 1
  end
  add $wsstsafety~planet_i 1
end
if ($wsstsafety~visible_shields = 0)
  return
end

setvar $CONTAINSSHIELDEDPLANET TRUE
gettimer $wsstsafety~planet_time
setvar $wsstsafety~planet_age ($wsstsafety~planet_time - $wsstsafety~owned_time)
if (($wsstsafety~owned_ready <> TRUE) or ($wsstsafety~planet_age < 0) or ($wsstsafety~planet_age > 60000))
  setvar $wsstsafety~owned_ready FALSE
  gosub :~planet~getplanets
  if ($planet~listcomplete <> TRUE)
    return
  end
  setarray $wsstsafety~owned_shields SECTORS
  setvar $wsstsafety~planet_i 1
  while ($wsstsafety~planet_i <= $planet~planetlistcount)
    if ($planet~planetlist[$wsstsafety~planet_i][4] > 0)
      setvar $wsstsafety~owned_sector $planet~planetlist[$wsstsafety~planet_i][1]
      add $wsstsafety~owned_shields[$wsstsafety~owned_sector] 1
    end
    add $wsstsafety~planet_i 1
  end
  gettimer $wsstsafety~owned_time
  setvar $wsstsafety~owned_ready TRUE
end
# Holo has names but no ownership. Every observed shield must be accounted for.
if ($wsstsafety~owned_shields[$wsstsafety~planetsector] = $wsstsafety~visible_shields)
  setvar $CONTAINSSHIELDEDPLANET FALSE
end
return

:wsstsafety~sectorfighters
setvar $wsstsafety~fightersafe true
setvar $wsstsafety~sectorfigs sector.figs.quantity[$wsstsafety~fightersector]
setvar $wsstsafety~sectorowner sector.figs.owner[$wsstsafety~fightersector]
if ($wsstsafety~sectorfigs > $wsstsafety~fighterlimit) and ($wsstsafety~sectorowner <> "yours") and ($wsstsafety~sectorowner <> "belong to your Corp")
	setvar $wsstsafety~fightersafe false
	# Offensive fighters resolve on entry; cap the exception by the current ship's load.
	if ($wsstsafety~allowoffensive = true) and (sector.figs.type[$wsstsafety~fightersector] = "Offensive")
		setvar $wsstsafety~offensivelimit ($player~fighters / 2)
		if ($wsstsafety~sectorfigs <= $wsstsafety~offensivelimit)
			setvar $wsstsafety~fightersafe true
		end
	end
end
return

:wsstsafety~scan
gosub :~player~quikstats
gosub :~wsstsafety~checkstats
setvar $wsstsafety~scansector 0
setvar $wsstsafety~aliengroup false
settextlinetrigger wsstsafety~wsst_scan_line :~wsstsafety~scan_line
send "sdsh"
pause

:wsstsafety~scan_line
setvar $wsstsafety~line currentline
getword $wsstsafety~line $wsstsafety~firstword 1
if ($wsstsafety~firstword = "Sector")
	setvar $wsstsafety~scansector 0
	setvar $wsstsafety~aliengroup false
	getword $wsstsafety~line $wsstsafety~sectorseparator 2
	# Density rows also begin with Sector; only holo headings have a colon.
	if ($wsstsafety~sectorseparator = ":")
		getword $wsstsafety~line $wsstsafety~sectornumber 3
		isnumber $wsstsafety~validsector $wsstsafety~sectornumber
		if ($wsstsafety~validsector = true)
			if (($wsstsafety~sectornumber >= 1) and ($wsstsafety~sectornumber <= SECTORS))
				setvar $wsstsafety~scansector $wsstsafety~sectornumber
				setvar $wsstsafety~alienfigs[$wsstsafety~scansector] 0
			end
		end
	end
elseif ($wsstsafety~firstword = "Warps")
	getwordpos $wsstsafety~line $wsstsafety~warps "Warps to Sector(s) :"
	if ($wsstsafety~warps = 1)
		return
	end
elseif ($wsstsafety~scansector > 0)
	cuttext $wsstsafety~line $wsstsafety~heading 1 9
	getwordpos $wsstsafety~heading $wsstsafety~colon ":"
	if ($wsstsafety~colon > 0)
		# Alien race names occupy the heading column; player/empty ships do not.
		setvar $wsstsafety~aliengroup false
		getwordpos $wsstsafety~line $wsstsafety~shipline ", w/ "
		if (($wsstsafety~colon = 9) and ($wsstsafety~shipline > 0) and ($wsstsafety~heading <> "Traders :") and ($wsstsafety~heading <> "Ships   :") and ($wsstsafety~heading <> "Federals:"))
			setvar $wsstsafety~aliengroup true
		end
	end
	if ($wsstsafety~aliengroup)
		gettext $wsstsafety~line $wsstsafety~fighters " w/ " " ftrs"
		striptext $wsstsafety~fighters ","
		isnumber $wsstsafety~validfighters $wsstsafety~fighters
		if ($wsstsafety~validfighters = true)
			if ($wsstsafety~fighters > $wsstsafety~alienfigs[$wsstsafety~scansector])
				setvar $wsstsafety~alienfigs[$wsstsafety~scansector] $wsstsafety~fighters
			end
		end
	end
end
settextlinetrigger wsstsafety~wsst_scan_line :~wsstsafety~scan_line
pause

# World Rob-Transport-Rob. The active ship is slot 1 at startup, as in WSST.
gosub :loadvars~loadvars
gosub :help~initialize
setvar $help~help[1] $help~tab&"WRTR <ship2> [minimum port cash] [dock|terra|alpha|rylos]"
setvar $help~help[2] $help~tab&"Start in ship 1 at Command or Citadel. Both ships need holo scanners."
setvar $help~help[3] $help~tab&"Scouts for two ports in mutual transport range; leaves the good ship parked on a bust."
setvar $help~help[4] $help~tab&"Uses ANSI holo. Skips aliens at 10% of ship fighters or more, except at Dock."
setvar $help~help[5] $help~tab&"Repairs at 10% total hold loss. Dock is the default shop."
gosub :help~helpfile
loadvar $game~actual_rob_factor
loadvar $laststealrobsector
getsectorparameter 1 "LRA" $last_crime
if ($last_crime <= 0)
	setvar $last_crime $laststealrobsector
end
setarray $ship_id 2
setarray $ship_sector 2
setarray $ship_range 2
setarray $ship_max_holds 2
setarray $ship_holds_lost 2
setarray $ship_fighters 2
setarray $parked 2
setarray $avoided sectors
setarray $rejected sectors
setarray $alien sectors
setarray $alien_figs sectors
setarray $seen sectors
setarray $scan_safe sectors
setarray $visited sectors
setarray $walk_stack sectors
setarray $travel_blocked sectors
setarray $travel_visit sectors
setarray $travel_next sectors
setarray $travel_queue sectors
setvar $timeout 20000
setvar $error "Usage: wrtr <ship2> [minimum port cash] [dock|terra|alpha|rylos]"
setvar $ship_id[2] $bot~parm1
isnumber $ok $ship_id[2]
if ($ok <> true)
	goto :stop
elseif ($ship_id[2] < 1)
	goto :stop
end
setvar $minimum 1
setvar $repair_name "dock"
setvar $arg 2
while ($arg <= 3)
	getword $bot~user_command_line $option $arg
	lowercase $option
	isnumber $ok $option
	if ($option = 0)
		# Omitted argument.
	elseif ($ok = true)
		if ($option < 1)
			goto :stop
		end
		setvar $minimum $option
	elseif ($option = "dock") or ($option = "terra") or ($option = "alpha") or ($option = "rylos")
		setvar $repair_name $option
	else
		goto :stop
	end
	add $arg 1
end
setvar $repair_port $map~stardock
if ($repair_name = "terra")
	setvar $repair_port 1
elseif ($repair_name = "alpha")
	setvar $repair_port $map~alpha_centauri
elseif ($repair_name = "rylos")
	setvar $repair_port $map~rylos
end
if ($repair_port < 1) or ($repair_port > sectors)
	setvar $error "The selected repair port is not recorded. Refresh the game map or select a known shop."
	goto :stop
end
if ($game~actual_rob_factor <= 0) and ($game~rob_factor <= 0)
	setvar $error "No usable rob factor. Refresh the bot's game settings."
	goto :stop
end
gosub :player~quikstats
if ($player~current_prompt = "Citadel")
	setvar $step "leaving the starting citadel"
	setdelaytrigger wrtr_timeout :timeout $timeout
	setstrigger wrtr_prompt :startup_command "Command [TL="
	send "qq"
	pause
	:startup_command
	killtrigger wrtr_timeout
	gosub :player~quikstats
elseif ($player~current_prompt <> "Command")
	setvar $error "Start WRTR at Command or Citadel."
	goto :stop
end
if ($player~alignment > -100) or ($player~experience <= 0) or ($player~ship_number = $ship_id[2])
	setvar $error "WRTR needs two different ships, positive experience and at least -100 alignment."
	goto :stop
end
setvar $slot 1
setvar $ship_id[1] $player~ship_number
setvar $ship_sector[1] $player~current_sector
setvar $ship_fighters[1] $player~fighters
gosub :ship_setup
gosub :sector~getavoids
setvar $i 1
while ($i <= $sector~avoidcount)
	setvar $avoid $sector~avoids[$i]
	isnumber $ok $avoid
	if ($ok = true) and ($avoid > 0) and ($avoid <= sectors)
		setvar $avoided[$avoid] true
	end
	add $i 1
end
if ($avoided[$repair_port] = true)
	setvar $error "The selected repair port is on the avoid list."
	goto :stop
end
setvar $target_slot 2
gosub :xport
gosub :ship_setup
window wrtr 315 135 "World Rob-Transport-Rob" ontop
setvar $window_open true

:main
gosub :check_turns
setvar $other (3 - $slot)
if ($parked[$slot] <> true)
	gosub :explore
	setvar $parked[$slot] true
	clientmessage "WRTR: ship "&$ship_id[$slot]&" found port "&$ship_sector[$slot]&"."
end
gosub :display
if ($parked[$other] <> true) or ($ship_sector[$slot] = $last_crime)
	setvar $target_slot $other
	gosub :xport
	goto :main
end

# A remote transporter arrival is not a fresh scan of the ship's surroundings.
setvar $scan_command "d"
gosub :scan
setvar $here $ship_sector[$slot]
if ($seen[$here] <> $scan_id)
	setvar $error "No complete live sector display before robbery."
	goto :stop
end
setvar $risk_fighters $player~fighters
setvar $risk_sector $here
gosub :check_alien
if ($scan_safe[$here] <> true) or ($alien_blocked = true)
	setvar $parked[$slot] false
	goto :main
end
gosub :rob
if ($result = "success")
	setvar $target_slot $other
	gosub :xport
elseif ($result = "bust")
	setvar $parked[$slot] false
	setvar $bust_message "WRTR: ship "&$ship_id[$slot]&" busted in "&$here&", lost "&$bust_loss&" holds ("&$ship_holds_lost[$slot]&"/"&$ship_max_holds[$slot]&" missing)."
	if (($ship_holds_lost[$slot] * 10) >= $ship_max_holds[$slot])
		clientmessage $bust_message&" Refurbing at "&$repair_port&"."
		setvar $goal $repair_port
		gosub :travel
		gosub :repair
		# Rejoin the survivor without moving it, then look for the replacement.
		setvar $goal $ship_sector[$other]
		gosub :travel
	else
		clientmessage $bust_message&" Below 10%; scouting a replacement port without refurbing."
	end
elseif ($result = "skip")
	setvar $rejected[$here] true
	setvar $parked[$slot] false
end
goto :main

:check_turns
if ($player~unlimitedgame <> true) and ($player~turns <= $bot~bot_turn_limit)
	setvar $error "Turn limit reached."
	goto :stop
end
return

:ship_setup
setvar $step "reading ship "&$ship_id[$slot]&" specifications"
setdelaytrigger wrtr_timeout :timeout $timeout
settextlinetrigger wrtr_spec :ship_spec "Transport Range:"
send "c;"
pause
:ship_spec
gettext currentline $ship_range[$slot] "Transport Range:" "Photon Missiles:"
striptext $ship_range[$slot] " "
gettext currentline $ship_max_holds[$slot] "Maximum Holds:" "Transport Range:"
striptext $ship_max_holds[$slot] " "
setstrigger wrtr_prompt :ship_spec_done "Command [TL="
send "q"
pause
:ship_spec_done
killtrigger wrtr_timeout
isnumber $ok $ship_range[$slot]
isnumber $holds_ok $ship_max_holds[$slot]
lowercase $player~scan_type
getwordpos $player~scan_type $holo "holo"
if ($ok <> true) or ($ship_range[$slot] < 1) or ($holo = 0) or ($holds_ok <> true) or ($ship_max_holds[$slot] < 1)
	setvar $error "Ship "&$ship_id[$slot]&" needs a working transporter and holographic scanner."
	goto :stop
end
setvar $ship_holds_lost[$slot] ($ship_max_holds[$slot] - $player~total_holds)
return

:xport
setvar $step "transporting to ship "&$ship_id[$target_slot]
setvar $xstart $ship_sector[$slot]
setvar $xdest $ship_sector[$target_slot]
setvar $risk_fighters $ship_fighters[$target_slot]
if ($xdest > 0)
	setvar $risk_sector $xdest
	gosub :check_alien
	if ($alien_blocked = true) or ($avoided[$xdest] = true)
		setvar $error "The other ship is parked in a blocked sector ("&$xdest&")."
		goto :stop
	end
	setvar $route_from $xstart
	setvar $route_to $xdest
	gosub :distance
	if ($hops < 0) or ($hops > $ship_range[$slot])
		setvar $error "Ship "&$ship_id[$target_slot]&" is not in confirmed transport range."
		goto :stop
	end
	if ($hops = 1)
		setvar $scan_command "sh"
		gosub :scan
		gosub :check_alien
		if ($seen[$xdest] <> $scan_id) or ($scan_safe[$xdest] <> true) or ($alien_blocked = true)
			setvar $error "The other ship's sector failed its live holo safety check ("&$xdest&")."
			goto :stop
		end
	end
end
setvar $step "transporting to ship "&$ship_id[$target_slot]
setdelaytrigger wrtr_timeout :timeout $timeout
setstrigger wrtr_choose :xport_choose "Choose which ship to beam to"
setvar $xkey "x"
if ($xstart <= 10) or ($xstart = $map~stardock)
	setvar $xkey "x*"
end
if ($xdest > 0)
	send $xkey&"      "
else
	settextlinetrigger wrtr_xheader :xport_header "Hops Type"
	send $xkey
end
pause

:xport_header
getwordpos currentline $hop_col "Hops Type"
:xport_next_row
settextlinetrigger wrtr_xrow :xport_row
pause
:xport_row
getwordpos currentline $pos "Choose which ship to beam to"
if ($pos = 1)
	goto :xport_choose
end
getword currentline $row_ship 1
if ($row_ship = $ship_id[$target_slot])
	getword currentline $row_sector 2
	cuttext currentline $row_hops ($hop_col - 2) 6
	striptext $row_hops " "
	isnumber $ok $row_hops
	isnumber $sector_ok $row_sector
	if ($ok = true) and ($sector_ok = true) and ($row_sector >= 1) and ($row_sector <= sectors) and ($row_hops >= 0) and ($row_hops <= $ship_range[$slot])
		setvar $risk_sector $row_sector
		gosub :check_alien
		if ($avoided[$row_sector] <> true) and ($alien_blocked <> true)
			setvar $xdest $row_sector
		end
	end
end
goto :xport_next_row

:xport_choose
killtrigger wrtr_choose
killtrigger wrtr_xheader
killtrigger wrtr_xrow
if ($xdest <= 0)
	setvar $error "Ship "&$ship_id[$target_slot]&" is not listed in transport range."
	goto :xport_quit_error
end
settextlinetrigger wrtr_xok :xport_accepted "Security code accepted"
settextlinetrigger wrtr_xrange :xport_denied "only has a transport range of"
settextlinetrigger wrtr_xmissing :xport_denied "not an available ship"
settextlinetrigger wrtr_xdenied :xport_denied "Access denied!"
setstrigger wrtr_xpassword :xport_denied "Enter the password"
send $ship_id[$target_slot]&"* "
pause

:xport_denied
setvar $error "Transport refused: "&currentline
goto :stop

:xport_quit_error
setstrigger wrtr_prompt :stop "Command [TL="
send "q"
pause

:xport_accepted
setstrigger wrtr_xexit :xport_exit "Choose which ship to beam to"
pause
:xport_exit
setstrigger wrtr_prompt :xport_done "Command [TL="
send "q"
pause
:xport_done
killalltriggers
gosub :player~quikstats
if ($player~ship_number <> $ship_id[$target_slot]) or ($player~current_sector <> $xdest) or ($player~current_prompt <> "Command")
	setvar $error "Transport did not end in the expected ship and sector."
	goto :stop
end
setvar $slot $target_slot
setvar $ship_sector[$slot] $xdest
setvar $ship_fighters[$slot] $player~fighters
return

# Scouts one live holo-verified hop at a time. A two-way edge lets the search backtrack.
:explore
setvar $scan_command "d"
gosub :scan
add $walk_id 1
setvar $depth 1
setvar $walk_stack[1] $ship_sector[$slot]
setvar $visited[$ship_sector[$slot]] $walk_id
while ($depth > 0)
	gosub :check_turns
	setvar $here $ship_sector[$slot]
	setvar $risk_fighters $player~fighters
	setvar $risk_sector $here
	gosub :check_alien
	if ($here > 10) and ($here <> $map~stardock) and ($here <> $ship_sector[$other]) and ($rejected[$here] <> true) and ($avoided[$here] <> true) and ($alien_blocked <> true) and ($scan_safe[$here] = true)
		if (port.exists[$here] = true) and (port.buildtime[$here] <= 0) and (port.class[$here] >= 1) and (port.class[$here] <= 8)
			getsectorparameter $here "BUSTED" $busted
			getsectorparameter $here "FAKEBUST" $fake
			if ($busted <> true) and ($fake <> true)
				setvar $pair_sector $here
				gosub :check_pair
				if ($in_range = true)
					return
				end
			end
		end
	end
	setvar $scan_command "sh"
	gosub :scan
	setvar $next 0
	setvar $best_score 999999
	setvar $edge 1
	while (sector.warps[$here][$edge] > 0)
		setvar $candidate sector.warps[$here][$edge]
		setvar $risk_sector $candidate
		gosub :check_alien
		if ($seen[$candidate] = $scan_id) and ($scan_safe[$candidate] = true) and ($alien_blocked <> true) and ($avoided[$candidate] <> true) and ($visited[$candidate] <> $walk_id) and (sector.navhaz[$candidate] = 0)
			getdistance $back $candidate $here
			if ($back < 0)
				setvar $route_from $candidate
				setvar $route_to $here
				gosub :distance
				setvar $back $hops
			end
			if ($back = 1)
				setvar $pair_sector $candidate
				gosub :check_pair
				if ($in_range = true)
					setvar $score 0
					getsectorparameter $candidate "BUSTED" $candidate_busted
					if (port.exists[$candidate] <> true) or ($rejected[$candidate] = true) or ($candidate_busted = true)
						setvar $score 1
					end
					if ($score < $best_score)
						setvar $best_score $score
						setvar $next $candidate
					end
				end
			end
		end
		add $edge 1
	end
	if ($next > 0)
		add $depth 1
		setvar $walk_stack[$depth] $next
		setvar $visited[$next] $walk_id
	else
		subtract $depth 1
		if ($depth < 1)
			setvar $error "No more eligible robbery ports in mutual transport range."
			goto :stop
		end
		setvar $next $walk_stack[$depth]
		setvar $risk_sector $next
		gosub :check_alien
		if ($seen[$next] <> $scan_id) or ($scan_safe[$next] <> true) or ($alien_blocked = true) or ($avoided[$next] = true) or (sector.navhaz[$next] <> 0)
			setvar $error "The scout's return route became unsafe at sector "&$next&"."
			goto :stop
		end
	end
	gosub :walk_hop
end
return

:travel
add $travel_id 1
setvar $next 0
while ($ship_sector[$slot] <> $goal)
	gosub :check_turns
	setvar $here $ship_sector[$slot]
	setvar $risk_fighters $player~fighters
	setvar $scan_command "sh"
	gosub :scan
	setvar $edge 1
	while (sector.warps[$here][$edge] > 0)
		setvar $candidate sector.warps[$here][$edge]
		setvar $risk_sector $candidate
		gosub :check_alien
		if ($seen[$candidate] <> $scan_id) or ($scan_safe[$candidate] <> true) or ($alien_blocked = true) or ($avoided[$candidate] = true) or (sector.navhaz[$candidate] <> 0)
			setvar $travel_blocked[$candidate] $travel_id
		end
		add $edge 1
	end
	if ($next > 0)
		setvar $next $travel_next[$here]
	end
	if ($next <= 0)
		gosub :plan_travel
	elseif ($travel_blocked[$next] = $travel_id)
		gosub :plan_travel
	end
	if ($next <= 0)
		setvar $error "No mapped safe route from "&$here&" to "&$goal&"; the other ship is still parked in "&$ship_sector[$other]&"."
		goto :stop
	end
	setvar $risk_sector $next
	gosub :check_alien
	if ($seen[$next] <> $scan_id) or ($scan_safe[$next] <> true) or ($alien_blocked = true) or ($avoided[$next] = true) or (sector.navhaz[$next] <> 0)
		setvar $error "Route to "&$goal&" could not verify sector "&$next&"."
		goto :stop
	end
	gosub :walk_hop
end
return

:plan_travel
# Walk incoming links from the goal to get the shortest directed route around exclusions.
setvar $next 0
setvar $risk_sector $goal
gosub :check_alien
if ($travel_blocked[$goal] = $travel_id) or ($alien_blocked = true) or ($avoided[$goal] = true) or (sector.navhaz[$goal] <> 0)
	return
end
add $plan_id 1
setvar $queue_head 1
setvar $queue_tail 1
setvar $travel_queue[1] $goal
setvar $travel_visit[$goal] $plan_id
while ($queue_head <= $queue_tail)
	setvar $route_sector $travel_queue[$queue_head]
	setvar $incoming 1
	while (sector.warpsin[$route_sector][$incoming] > 0)
		setvar $prior sector.warpsin[$route_sector][$incoming]
		if ($prior = $here)
			setvar $next $route_sector
			return
		end
		if ($travel_visit[$prior] <> $plan_id) and ($travel_blocked[$prior] <> $travel_id) and ($avoided[$prior] <> true) and (sector.navhaz[$prior] = 0)
			setvar $risk_sector $prior
			gosub :check_alien
			if ($alien_blocked <> true)
				setvar $travel_visit[$prior] $plan_id
				setvar $travel_next[$prior] $route_sector
				add $queue_tail 1
				setvar $travel_queue[$queue_tail] $prior
			end
		end
		add $incoming 1
	end
	add $queue_head 1
end
return

:walk_hop
setvar $step "moving one hop to sector "&$next
setdelaytrigger wrtr_timeout :timeout $timeout
setstrigger wrtr_prompt :walk_done "Command [TL="
setstrigger wrtr_refusal :walk_refusal "Do you want to engage the TransWarp drive?"
setstrigger wrtr_auto :walk_refusal "Engage the Autopilot?"
setstrigger wrtr_surrender :walk_refusal "Do you wish to surrender?"
send "m "&$next&"*"
pause
:walk_refusal
setvar $error "Unexpected movement prompt on the verified hop: "&currentline
goto :stop
:walk_done
getwordpos currentline $arrived "]:["&$next&"]"
if ($arrived = 0)
	setstrigger wrtr_prompt :walk_done "Command [TL="
	pause
end
killalltriggers
gosub :player~quikstats
if ($player~current_sector <> $next) or ($player~ship_number <> $ship_id[$slot]) or ($player~current_prompt <> "Command")
	setvar $error "The ship did not complete the verified hop to sector "&$next&"."
	goto :stop
end
setvar $ship_sector[$slot] $next
setvar $ship_fighters[$slot] $player~fighters
return

:rob
setvar $step "robbing port "&$here
setvar $result ""
setvar $can_rob false
setvar $estimate -1
setvar $amount 0
setvar $before_rob_holds $player~total_holds
setvar $bust_loss -1
setdelaytrigger wrtr_timeout :timeout $timeout
setstrigger wrtr_port :rob_menu "Enter your choice"
settextlinetrigger wrtr_rob_option :rob_option "<R> Rob this Port"
setslinetrigger wrtr_build :rob_build "This port is under construction."
setstrigger wrtr_construct :rob_construct "Do you want to initiate construction on this port?"
send "p"
pause
:rob_build
setvar $result "skip"
killtrigger wrtr_prompt
setstrigger wrtr_prompt :rob_done "Command [TL="
pause
:rob_construct
setvar $result "skip"
killtrigger wrtr_prompt
setstrigger wrtr_prompt :rob_done "Command [TL="
send "n"
pause
:rob_option
setvar $can_rob true
pause
:rob_menu
# A redraw of the preceding Command prompt may arrive while P is in flight.
killtrigger wrtr_prompt
setstrigger wrtr_prompt :rob_done "Command [TL="
if ($result = "skip") or ($can_rob <> true)
	send "q"
	pause
end
setstrigger wrtr_pause :rob_pause "[Pause]"
setstrigger wrtr_thief :rob_thievery "(R)ob this port"
send "r"
pause
:rob_pause
send "*"
pause
:rob_thievery
killtrigger wrtr_pause
settextlinetrigger wrtr_cash :rob_cash "port has in excess of"
setstrigger wrtr_amount :rob_amount "How many credits do you want to try to embezzle"
settextlinetrigger wrtr_bust :rob_busted "Busted!"
settextlinetrigger wrtr_fake :rob_fake "caught stealing here before"
settextlinetrigger wrtr_success :rob_success "Success!"
send "r"
pause
:rob_cash
getword currentline $estimate 11
striptext $estimate ","
isnumber $ok $estimate
if ($ok <> true)
	setvar $estimate -1
end
pause
:rob_amount
if ($estimate < 0)
	setvar $result "bad estimate"
	send "0*"
	pause
end
setvar $available (($estimate * 10) / 9)
if ($available >= $minimum)
	setprecision 8
	if ($game~actual_rob_factor > 0)
		setvar $amount (($player~experience * 300) / $game~actual_rob_factor)
	else
		setvar $amount ($player~experience * $game~rob_factor)
	end
	setprecision 0
	multiply $amount 1
	if ($amount > $available)
		setvar $amount $available
	end
	if ($amount < 1)
		setvar $result "zero rob limit"
	end
end
if ($amount = 0) and ($result = "")
	setvar $result "skip"
end
send $amount&"*"
pause
:rob_fake
getword currentline $first 1
if ($first = "R") or ($first = "P") or ($first = "S:")
	settextlinetrigger wrtr_fake :rob_fake "caught stealing here before"
else
	setvar $result "skip"
end
pause
:rob_busted
getword currentline $first 1
if ($first = "R") or ($first = "P") or ($first = "S:")
	settextlinetrigger wrtr_bust :rob_busted "Busted!"
elseif ($amount > 0) and ($result <> "skip")
	setvar $result "bust"
	settextlinetrigger wrtr_fine :rob_fine " fines you "
else
	setvar $result "skip"
end
pause
:rob_fine
getwordpos currentline $fine_prefix "He arrives shortly and fines you "
if ($fine_prefix = 1)
	gettext currentline $reported_loss "fines you " " Cargo Hold"
	striptext $reported_loss ","
	isnumber $ok $reported_loss
	if ($ok = true)
		setvar $bust_loss $reported_loss
	end
else
	settextlinetrigger wrtr_fine :rob_fine " fines you "
end
pause
:rob_success
getword currentline $first 1
getwordpos currentline $prefix "You connect to their control computer"
if ($first <> "Success!") and ($prefix <> 1)
	settextlinetrigger wrtr_success :rob_success "Success!"
elseif ($amount > 0)
	setvar $result "success"
end
pause
:rob_done
killalltriggers
if ($result = "bad estimate") or ($result = "zero rob limit")
	setvar $error "Stopped at port "&$here&": "&$result&"."
	goto :stop
elseif ($result = "success") or ($result = "bust")
	setvar $last_crime $here
	setvar $laststealrobsector $here
	savevar $laststealrobsector
	setsectorparameter 1 "LRA" $here
	if ($result = "bust")
		setsectorparameter $here "BUSTED" true
	else
		add $credits_robbed $amount
		add $robberies 1
	end
elseif ($amount > 0)
	setvar $error "The server returned to Command without confirming the robbery result."
	goto :stop
else
	setvar $result "skip"
end
gosub :player~quikstats
setvar $ship_fighters[$slot] $player~fighters
if ($result = "bust")
	# Use the live deficit so existing damage and any missing payout line are covered.
	if ($player~ship_number <> $ship_id[$slot]) or ($player~current_sector <> $here) or ($player~total_holds < 1)
		setvar $error "Could not verify remaining cargo holds after the bust."
		goto :stop
	end
	setvar $ship_holds_lost[$slot] ($ship_max_holds[$slot] - $player~total_holds)
	setvar $observed_loss ($before_rob_holds - $player~total_holds)
	if ($bust_loss <> $observed_loss)
		setvar $bust_loss $observed_loss
	end
end
return

:repair
setvar $holds_needed ($ship_max_holds[$slot] - $player~total_holds)
if ($holds_needed <= 0)
	return
end
setvar $step "repairing ship "&$ship_id[$slot]&" at "&$repair_port
setvar $repair_error ""
setvar $stock -1
setdelaytrigger wrtr_timeout :timeout $timeout
setstrigger wrtr_prompt :repair_done "Command [TL="
settextlinetrigger wrtr_hold_line :repair_stock "A  Cargo holds"
setstrigger wrtr_shop :repair_menu "Which item do you wish to buy?"
setstrigger wrtr_pause :repair_pause "[Pause]"
if ($repair_port = $map~stardock)
	send "p s s p"
else
	send "p ty"
end
pause
:repair_pause
send "*"
pause
:repair_stock
getword currentline $stock 10
striptext $stock ","
pause
:repair_menu
killtrigger wrtr_hold_line
isnumber $ok $stock
if ($ok <> true) or ($stock < $holds_needed)
	setvar $repair_error "Repair shop cannot supply all "&$holds_needed&" holds."
	goto :repair_exit
end
setstrigger wrtr_quantity :repair_quantity "How many Cargo Holds do you want installed?"
send "a"
pause
:repair_quantity
settextlinetrigger wrtr_price :repair_price "The cost for "
setstrigger wrtr_confirm :repair_confirm "Are you still interested in buying them?"
setvar $quote -1
send $holds_needed&"*"
pause
:repair_price
getword currentline $quote 8
striptext $quote ","
pause
:repair_confirm
setstrigger wrtr_shop :repair_exit "Which item do you wish to buy?"
isnumber $ok $quote
if ($ok <> true) or ($quote < 0) or ($quote > $player~credits)
	setvar $repair_error "Cannot verify or afford the full repair quote."
	send "n"
else
	send "y"
end
pause
:repair_exit
if ($repair_port = $map~stardock)
	send "qqq"
else
	send "q"
end
pause
:repair_done
killalltriggers
gosub :player~quikstats
if ($repair_error <> "")
	setvar $error $repair_error
	goto :stop
end
if ($player~ship_number <> $ship_id[$slot]) or ($player~current_sector <> $repair_port) or ($player~total_holds <> $ship_max_holds[$slot])
	setvar $error "Full hold repair was not confirmed; the other ship has not moved."
	goto :stop
end
add $repairs 1
setvar $ship_holds_lost[$slot] 0
subtract $credits_robbed $quote
return

:display
if ($window_open = true)
	setwindowcontents wrtr "Ship "&$ship_id[1]&": "&$ship_sector[1]&" ("&$ship_holds_lost[1]&" holds missing)*Ship "&$ship_id[2]&": "&$ship_sector[2]&" ("&$ship_holds_lost[2]&" holds missing)*Robberies: "&$robberies&"*Repairs: "&$repairs&"*Credits after repairs: "&$credits_robbed
end
return

:timeout
setvar $error "Timed out while "&$step&". No further commands sent."
:stop
killalltriggers
clientmessage "WRTR: "&$error
halt

:check_pair
setvar $in_range false
setvar $route_from $pair_sector
setvar $route_to $ship_sector[$other]
gosub :distance
if ($hops < 0) or ($hops > $ship_range[$slot])
	return
end
setvar $route_from $ship_sector[$other]
setvar $route_to $pair_sector
gosub :distance
if ($hops >= 0) and ($hops <= $ship_range[$other])
	setvar $in_range true
end
return

:distance
getdistance $hops $route_from $route_to
if ($hops >= 0)
	return
end
# WSST's manual computer route fallback. Decline any offer to clear avoids.
setvar $step "plotting "&$route_from&" to "&$route_to
setdelaytrigger wrtr_timeout :timeout $timeout
setstrigger wrtr_prompt :distance_computer "Computer command"
send "c"
pause
:distance_computer
setstrigger wrtr_prompt :distance_exit "Computer command"
settextlinetrigger wrtr_path :distance_path "The shortest path ("
settexttrigger wrtr_clear :distance_decline "clear all avoids"
settexttrigger wrtr_clear2 :distance_decline "clear your avoids"
send "f"&$route_from&"*"&$route_to&"*"
pause
:distance_path
getword currentline $hops 4
striptext $hops "("
isnumber $ok $hops
if ($ok <> true)
	setvar $hops -1
end
pause
:distance_decline
killtrigger wrtr_clear
killtrigger wrtr_clear2
send "n"
pause
:distance_exit
killtrigger wrtr_path
killtrigger wrtr_clear
killtrigger wrtr_clear2
setstrigger wrtr_prompt :distance_done "Command [TL="
send "q"
pause
:distance_done
killtrigger wrtr_timeout
return

:scan
add $scan_id 1
setvar $scan_sector 0
setvar $scan_started false
setvar $scan_color false
setvar $step "scanning for ships and defenses"
setdelaytrigger wrtr_timeout :timeout $timeout
settextlinetrigger wrtr_scan :scan_line
send $scan_command
pause
:scan_line
getword currentline $field 1
getword currentline $separator 2
if ($field = "Command")
	getwordpos currentline $pos "Command [TL="
	if ($pos = 1) and ($scan_started = true)
		goto :scan_done
	end
elseif ($field = "Deployed")
	getwordpos currentline $report "Deployed Fighters Report Sector "
	if ($report = 1)
		getword currentline $report_sector 5
		striptext $report_sector ":"
		isnumber $ok $report_sector
		gettext currentansiline $report_owner ": " "'s"
		getwordpos $report_owner $marker (#27&"[1;36m"& #27&"[33m")
		if ($ok = true) and ($report_sector >= 1) and ($report_sector <= sectors) and ($marker > 0)
			setvar $alien[$report_sector] true
			setvar $alien_figs[$report_sector] -1
		end
	end
elseif ($field = "Sector") and ($separator = ":")
	# Compact holo entries end at the next sector heading, without a Warps footer.
	if ($scan_sector > 0)
		setvar $seen[$scan_sector] $scan_id
	end
	getword currentline $scan_sector 3
	isnumber $ok $scan_sector
	if ($ok <> true) or ($scan_sector < 1) or ($scan_sector > sectors)
		setvar $scan_sector 0
	else
		# Quickstats can leave a Command prompt in flight ahead of this scan.
		if ($scan_started <> true)
			setvar $scan_started true
			setstrigger wrtr_prompt :scan_done "Command [TL="
		end
		setvar $scan_safe[$scan_sector] true
		setvar $alien[$scan_sector] false
		setvar $alien_figs[$scan_sector] 0
		getwordpos currentansiline $ansi_pos #27
		if ($ansi_pos > 0)
			setvar $scan_color true
		end
	end
elseif ($scan_sector > 0)
	if ($field = "Warps")
		getwordpos currentline $pos "Warps to Sector(s)"
		if ($pos = 1)
			setvar $seen[$scan_sector] $scan_id
			setvar $scan_sector 0
		end
	else
		gosub :scan_hazards
	end
end
settextlinetrigger wrtr_scan :scan_line
pause

:scan_hazards
cuttext currentline $label 1 9
getwordpos $label $colon ":"
getwordpos currentline $ship_text ", w/ "
getwordpos currentline $fighter_text " ftrs"
if ($colon = 9) and ($fighter_text > 0) and ($label <> "Traders :") and ($label <> "Ships   :") and ($label <> "Federals:") and ($label <> "Fighters:") and ($label <> "Mines   :") and ($label <> "Planets :") and ($label <> "Ports   :") and ($label <> "Beacon  :")
	gettext currentansiline $alien_color ": " ","
	getwordpos $alien_color $marker (#27&"[1;36m"& #27&"[")
	getwordpos $alien_color $red_marker (#27&"[0;31m")
	# The race heading also catches custom edits with a different alien palette.
	if ($marker > 0) or ($ship_text > 0) or ($red_marker > 0)
		setvar $alien[$scan_sector] true
		gettext currentline $aliens_in_ship " w/ " " ftrs"
		striptext $aliens_in_ship ","
		isnumber $ok $aliens_in_ship
		if ($ok <> true) or ($ship_text = 0)
			setvar $alien_figs[$scan_sector] -1
		elseif ($alien_figs[$scan_sector] >= 0) and ($aliens_in_ship > $alien_figs[$scan_sector])
			setvar $alien_figs[$scan_sector] $aliens_in_ship
		end
	end
end
getwordpos currentline $shielded "(Shielded)"
getwordpos currentline $construction "Under Construction"
getwordpos currentline $armid "(Type 1 Armid)"
getwordpos currentline $limpet "(Type 2 Limpet)"
if ($shielded > 0) or ($field = "Traders")
	setvar $scan_safe[$scan_sector] false
elseif ($construction > 0)
	setvar $rejected[$scan_sector] true
elseif ($label = "Fighters:") or ($armid > 0) or ($limpet > 0)
	getwordpos currentline $friendly "belong to your Corp"
	getwordpos currentline $mine "(yours)"
	if ($friendly = 0) and ($mine = 0)
		setvar $scan_safe[$scan_sector] false
	end
end
return

:check_alien
setvar $alien_blocked false
if ($risk_sector <> $map~stardock) and ($alien[$risk_sector] = true)
	if ($alien_figs[$risk_sector] < 0) or (($alien_figs[$risk_sector] * 10) >= $risk_fighters)
		setvar $alien_blocked true
	end
end
return

:scan_done
killtrigger wrtr_prompt
killtrigger wrtr_scan
killtrigger wrtr_timeout
if ($scan_color <> true)
	setvar $error "No ANSI sector display received. Check that ANSI and the holo scanner are enabled."
	goto :stop
end
if ($scan_sector > 0)
	setvar $seen[$scan_sector] $scan_id
end
return

include "source\include\loadvars"
include "source\include\help"
include "source\include\sector"
include "source\include\player"

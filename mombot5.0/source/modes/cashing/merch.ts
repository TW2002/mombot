gosub :loadvars~loadvars

gosub :help~initialize
setvar $help~help[1] $help~tab&"           Visits all ports in grid and sells organics          "
setvar $help~help[2] $help~tab&"           and/or equipment.       "
setvar $help~help[3] $help~tab&"       "
setvar $help~help[4] $help~tab&" merch [min product] [o | e] {args}  "
setvar $help~help[5] $help~tab&"       "
setvar $help~help[6] $help~tab&"Arguments:"
setvar $help~help[7] $help~tab&"    {neg/hold}   Determines planet negotiate or hold "
setvar $help~help[8] $help~tab&"                 selling approach"
setvar $help~help[9] $help~tab&"     {skipcim}   Uses current cim data and skips searching"
setvar $help~help[10] $help~tab&"       {docim}   Does cim check before starting and skips searching"
setvar $help~help[11] $help~tab&"     {buyfuel}   Buys all the fuel in fuel selling ports on route"
setvar $help~help[12] $help~tab&"      {upfuel}   upgrade fuel ore ports (usually with buyfuel)"
setvar $help~help[13] $help~tab&"        {half}   sell half of port (neg only for now) "
setvar $help~help[14] $help~tab&"       {upequ}   upgrade good equipment ports"
setvar $help~help[15] $help~tab&"       {uporg}   upgrade good organics ports"
setvar $help~help[16] $help~tab&"   {checkmcic}   make small trades at non-upgraded ports missing mcic"
setvar $help~help[17] $help~tab&"    {upmcic #}   maximum mcic to upgrade (default: -60)"
setvar $help~help[18] $help~tab&"  {sellmcic #}   minimum mcic to sell product (default: none)"
setvar $help~help[19] $help~tab&"    {minpct #}   minimum percent to sell to a port (default: 50)"
setvar $help~help[20] $help~tab&" {file [file]}   only go to sectors in [file], one sector per line"
setvar $help~help[21] $help~tab&"   {equmcic #}   equipment mcic threshold for upgrading"
gosub :help~helpfile

gosub :player~quikstats
setvar $startinglocation $player~current_prompt
setvar $startingsector $player~current_sector

if ($startinglocation <> "Citadel")
	setvar $switchboard~message "You must run Planet Merchant command from a Citadel prompt.*"
	gosub :switchboard~switchboard
	halt
end

send "q"
swaiton "Planet command (?"
gosub :planet~getplanetinfo
send "c"

if ($planet~citadel < 4)
	setvar $switchboard~message "You must run Planet Merchant from at least a level 4 planet.*"
	gosub :switchboard~switchboard
	halt
end

setvar $merchant~merch_args $bot~user_command_line
gosub :merchant~merch_options
if ($merchant~merch_options_ok <> true)
	halt
end

getwordpos " "&$bot~user_command_line&" " $merchant~automerch_pos " __automerch_child__ "
if ($merchant~automerch_pos > 0)
	setvar $merchant~automerch_child true
	setvar $merchant~automerch_result "running"
	savevar $merchant~automerch_result
	setvar $merchant~automerch_sales 0
	savevar $merchant~automerch_sales
else
	setvar $merchant~automerch_child false
end

gosub :merchant~run_merch
if ($merchant~automerch_child = true)
	savevar $merchant~automerch_sales
	savevar $merchant~automerch_revenue
	savevar $merchant~automerch_revenue_known
	savevar $merchant~automerch_exhausted
	savevar $merchant~automerch_result
end

gosub :player~quikstats
if ($startingsector <> $player~current_sector)
	send "p"&$startingsector&"*y"
end
if ($merchant~creditstop = true)
	setvar $switchboard~message "Planet Merchant stopped because there are not enough credits to fully upgrade the next port.*"
elseif ($merchant~fuelstop = true)
	setvar $switchboard~message "Planet Merchant stopped at fuel reserve and returned home.*"
else
	setvar $switchboard~message "Planet Merchant completed.*"
end
gosub :switchboard~switchboard
halt

# includes:
include "source\include\loadvars"
include "source\include\help"
include "source\include\planet"
include "source\include\player"
include "source\include\merchant"
include "source\include\switchboard.ts"

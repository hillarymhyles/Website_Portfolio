
identification division.
program-id. PRICING-API.

data division.
working-storage section.

01 commission-type pic x(20).
01 character-count pic 9.
01 accessory-choice pic x(3).
01 background-choice pic x(3).
01 commercial-choice pic x(3).
01 rush-choice pic x(3).

01 base-price pic 9(5)v99.
01 addon-total pic 9(5)v99.
01 final-total pic 9(5)v99.
01 extra-characters pic 9.

01 base-display pic 9(5).99.
01 addon-display pic 9(5).99.
01 total-display pic 9(5).99.

procedure division.

main-logic.

    accept commission-type.
    accept character-count.
    accept accessory-choice.
    accept background-choice.
    accept commercial-choice.
    accept rush-choice.

    move 0 to base-price.
    move 0 to addon-total.

    evaluate function trim(commission-type)
        when "bust"
            move 30 to base-price
        when "halfbody"
            move 40 to base-price
        when "fullbody"
            move 50 to base-price
        when other
            display "ERROR|Invalid commission type"
            stop run
    end-evaluate.

    if character-count < 1 or character-count > 3
        display "ERROR|Invalid character count"
        stop run
    end-if.

    compute extra-characters = character-count - 1.
    compute addon-total = extra-characters * 15.

    if function trim(accessory-choice) = "yes"
        add 10 to addon-total
    end-if.

    if function trim(background-choice) = "yes"
        add 20 to addon-total
    end-if.

    if function trim(commercial-choice) = "yes"
        add 30 to addon-total
    end-if.

    if function trim(rush-choice) = "yes"
        add 25 to addon-total
    end-if.

    compute final-total = base-price + addon-total.

    move base-price to base-display.
    move addon-total to addon-display.
    move final-total to total-display.

    display "OK|" base-display
        "|" addon-display
        "|" total-display.

    stop run.

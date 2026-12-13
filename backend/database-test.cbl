
identification division.
program-id. DATABASE-TEST.

data division.
working-storage section.

01 db-handle usage pointer.
01 error-message usage pointer.
01 open-result pic s9(9) comp-5.
01 exec-result pic s9(9) comp-5.
01 close-result pic s9(9) comp-5.

01 db-filename pic x(100)
   value z"backend/commissions.db".

01 insert-sql pic x(500)
   value z"INSERT INTO commission_requests (username, email, commission_type, character_count, base_price, addon_total, final_total) VALUES ('TestUser', 'test@example.com', 'halfbody', 1, 40.00, 0.00, 40.00);".

01 callback-pointer usage pointer value null.
01 callback-data usage pointer value null.

procedure division.

main-logic.

    display "Connecting to SQLite...".

    call static "sqlite3_open"
        using by reference db-filename
              by reference db-handle
        returning open-result.

    if open-result not = 0
        display "Could not open database."
        stop run
    end-if.

    display "Database connection successful!".

    display "Inserting test commission...".

    call static "sqlite3_exec"
        using by value db-handle
              by reference insert-sql
              by value callback-pointer
              by value callback-data
              by reference error-message
        returning exec-result.

    if exec-result = 0
        display "Test commission inserted successfully!"
    else
        display "Database insert failed."
    end-if.

    call static "sqlite3_close"
        using by value db-handle
        returning close-result.

    display "Database connection closed.".

    stop run.

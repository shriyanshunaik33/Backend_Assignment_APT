-- orders table

CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    customer_name VARCHAR(100) NOT NULL,
    product_name VARCHAR(100) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- function for realtime postgres notifications

CREATE OR REPLACE FUNCTION notify_order_change()
RETURNS TRIGGER AS $$

DECLARE
    payload JSON;

BEGIN

    -- send old row for delete
    IF TG_OP = 'DELETE' THEN

        payload = json_build_object(
            'operation', TG_OP,
            'table', TG_TABLE_NAME,
            'data', row_to_json(OLD),
            'timestamp', NOW()
        );

    ELSE

        payload = json_build_object(
            'operation', TG_OP,
            'table', TG_TABLE_NAME,
            'data', row_to_json(NEW),
            'timestamp', NOW()
        );

    END IF;


    -- notify listener
    PERFORM pg_notify(
        'orders_channel',
        payload::TEXT
    );


    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;

    RETURN NEW;

END;

$$ LANGUAGE plpgsql;


/* trigger */

DROP TRIGGER IF EXISTS orders_notify_trigger ON orders;

CREATE TRIGGER orders_notify_trigger
AFTER INSERT OR UPDATE OR DELETE
ON orders
FOR EACH ROW
EXECUTE FUNCTION notify_order_change();


-- sample data

INSERT INTO orders (
    customer_name,
    product_name,
    status
)
VALUES
    (
        'Rajesh Sharma',
        'NIFTY 50 FUT',
        'CONFIRMED'
    ),
    (
        'Priya Mehta',
        'BANKNIFTY 23JAN PE',
        'PROCESSING'
    ),
    (
        'Arjun Verma',
        'RELIANCE EQ',
        'PENDING'
    );
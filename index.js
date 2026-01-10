// server.js
import {createServer} from "http";
import { Route53Client, ChangeResourceRecordSetsCommand } from "@aws-sdk/client-route-53"; // ES Modules import

const config = {
    region: "us-west-2",
    credentials: {
        accessKeyId: process.env.accessKeyId,
        secretAccessKey: process.env.secretAccessKey
    }
};
const client = new Route53Client(config);

const input = (ip) => {
   return {
        ChangeBatch: {
            Changes: [
                {
                    Action: "UPSERT",
                    ResourceRecordSet: {
                        Name: "books.shaw.me.uk.",
                        ResourceRecords: [
                            {
                                Value: `${ip}`
                            }
                        ],
                        TTL: 60,
                        Type: "A"
                    }
                }
            ],
                Comment
        :
            "local NAS"
        }
    ,
        HostedZoneId: "Z0301658M4145HYH239Y"
    }
};


const server = createServer((req, res) => {
    // Only handle GET requests
    if (req.method !== 'GET') {
        res.writeHead(405, { 'Content-Type': 'text/plain' });
        res.end('Method Not Allowed\n');
        return;
    }

    // Get client IP address
    // Works behind most proxies/load balancers
    const clientIp =
        req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||  // most common proxy header
        req.headers['x-real-ip'] ||                               // some proxies
        req.socket.remoteAddress ||                               // direct connection
        'Unknown';

    // Remove IPv6 prefix if present (common when testing locally)
    const cleanIp = clientIp.startsWith('::ffff:')
        ? clientIp.substring(7)
        : clientIp;

    // Set response headers
    res.writeHead(200, {
        'Content-Type': 'text/plain',
        'X-Content-Type-Options': 'nosniff'
    });

    // Send the IP address
    res.end(`Your IP address is: ${cleanIp}\n`);
    console.log('Sending...');
    const command = new ChangeResourceRecordSetsCommand(input(`${cleanIp}`));
    console.log('...Sent');
    client.send(command);
});

// You can also add a specific route if you want
// e.g. only respond on /ip or /my-ip
server.on('request', (req, res) => {
    if (req.url === '/' || req.url === '/ip' || req.url === '/my-ip') {
        // the handler above already runs
    } else {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not Found\n');
    }
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}/`);
    console.log('Pls send a GET request to / or /ip to see your client IP');
});

# 💌 Alice & Bob Messenger

A serverless messaging app built on AWS demonstrating the full lifecycle of a message — from typing to delivery to read receipts — using API Gateway, Lambda, and DynamoDB.

---

## Architecture

```
Alice's App                          Bob's App
    │                                    │
    │  POST /messages                    │  GET /messages/unread (every 3s)
    ▼                                    ▼
API Gateway  ──────────────────────  API Gateway
    │                                    │
    ▼                                    ▼
Lambda (sendMessage)              Lambda (getUnread)
    │                                    │
    ├── Write message to DynamoDB        └── Read unread list from DynamoDB
    └── Add to Bob's unread list              └── BatchGet full messages
                                                        │
                                         PATCH /messages/:id (markRead)
                                                        │
                                              Lambda (markRead)
                                                        │
                                              TransactWrite:
                                              ├── Set status = READ
                                              └── Remove from unread list
```

---

## Message Flow

| Step             | What happens                                                                              |
| ---------------- | ----------------------------------------------------------------------------------------- |
| ① Alice types    | Message exists only in local state — nothing hits the network                             |
| ② POST /messages | App fires a request to API Gateway → Lambda → DynamoDB. Server replies `201` in ~50–100ms |
| ③ Server stores  | Message written with status `DELIVERED` + messageId added to Bob's unread list            |
| ④ Bob polls      | Bob's app polls `GET /messages/unread` every 3 seconds                                    |
| ⑤ Bob reads      | Message appears on Bob's screen. App fires `PATCH` to mark as `READ`, clears unread list  |

---

## AWS Stack

| Service                | Purpose                        | Free Tier                  |
| ---------------------- | ------------------------------ | -------------------------- |
| **API Gateway**        | HTTP endpoints                 | 1M calls/month (12 months) |
| **Lambda**             | Business logic                 | 1M requests/month forever  |
| **DynamoDB**           | Message storage + unread lists | 25 WCU/RCU + 25GB forever  |
| **CloudFormation/SAM** | Infrastructure as code         | Always free                |

All resources stay within the **AWS Free Tier** for typical development use.

---

## DynamoDB Schema

Single-table design — one table, two item types.

**Table name:** `messaging-app-messages`

| Item Type   | PK               | SK                        | Attributes                                      |
| ----------- | ---------------- | ------------------------- | ----------------------------------------------- |
| Message     | `CONV#alice#bob` | `{timestamp}#{messageId}` | senderId, receiverId, content, status, serverTs |
| Unread list | `USER#{userId}`  | `UNREAD`                  | unreadItems[ ]                                  |

The `PK` for conversations is always sorted alphabetically (`CONV#alice#bob` not `CONV#bob#alice`) so the same key is produced regardless of who sends the message.

---

## Project Structure

```
messaging-app/
├── client/                 # Next.js frontend (Alice & Bob UI)
│   ├── app/
│   │   ├── page.tsx        # Main page — two chat windows side by side
│   │   └── layout.tsx      # Root layout + fonts
│   ├── components/
│   │   └── ChatWindow.tsx  # Chat UI component with polling loop
│   └── lib/
│       ├── api.ts          # API helper functions
│       └── types.ts        # TypeScript types
├── lambda/
│   ├── sendMessage/        # POST /messages
│   │   └── index.mjs
│   ├── getUnread/          # GET /messages/unread
│   │   └── index.mjs
│   └── markRead/           # PATCH /messages/:id
│       └── index.mjs
└── infra/
    └── template.yaml       # SAM template — defines all AWS resources
```

---

## Prerequisites

- [Node.js 20+](https://nodejs.org)
- [AWS CLI](https://aws.amazon.com/cli/)
- [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html)
- An AWS account with an IAM user configured

---

## Setup

### 1. Clone the repo

```bash
git clone https://github.com/your-username/messaging-app.git
cd messaging-app
```

### 2. Configure AWS credentials

```bash
aws configure
# Enter your IAM user Access Key ID, Secret Access Key, and region (ap-southeast-1)
```

### 3. Deploy the backend

```bash
cd infra
sam build && sam deploy --guided
```

Follow the prompts. At the end you'll see:

```
Outputs:
ApiUrl = https://your-id.execute-api.ap-southeast-1.amazonaws.com/Prod
```

Copy the `ApiUrl`.

### 4. Configure the frontend

```bash
cd client
cp .env.example .env.local
```

Edit `.env.local`:

```bash
NEXT_PUBLIC_API_URL=https://your-id.execute-api.ap-southeast-1.amazonaws.com/Prod
```

### 5. Install frontend dependencies and run

```bash
cd client
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — you'll see Alice and Bob side by side. Type a message as Alice and within 3 seconds it appears on Bob's screen with a ✓✓ read receipt.

---

## Environment Variables

| Variable              | Where                            | Description               |
| --------------------- | -------------------------------- | ------------------------- |
| `NEXT_PUBLIC_API_URL` | `client/.env.local`              | Your API Gateway base URL |
| `TABLE_NAME`          | Set by SAM automatically         | DynamoDB table name       |
| `AWS_REGION`          | Set by AWS runtime automatically | Lambda execution region   |

---

## Useful Commands

```bash
# Deploy backend changes
cd infra && sam build && sam deploy

# View Lambda logs
aws logs tail /aws/lambda/messaging-sendMessage --region ap-southeast-1 --since 5m
aws logs tail /aws/lambda/messaging-getUnread --region ap-southeast-1 --since 5m
aws logs tail /aws/lambda/messaging-markRead --region ap-southeast-1 --since 5m

# Clear Bob's unread list
aws dynamodb delete-item \
  --table-name messaging-app-messages \
  --region ap-southeast-1 \
  --key "{\"PK\":{\"S\":\"USER#bob\"},\"SK\":{\"S\":\"UNREAD\"}}"

# Check all stack resources
aws cloudformation describe-stack-resources \
  --stack-name messaging-app \
  --region ap-southeast-1 \
  --query "StackResources[].{Resource:ResourceType,Status:ResourceStatus,Name:LogicalResourceId}" \
  --output table

# Tear everything down
aws cloudformation delete-stack --stack-name messaging-app --region ap-southeast-1
```

---

## Known Limitations

- **No authentication** — any client can send messages as any user. Add Cognito as a next step.
- **Short polling** — Bob's app polls every 3 seconds. Upgrade to WebSockets via API Gateway for real-time delivery.
- **No pagination** — the unread list fetches all items at once. Add pagination for production use.
- **Single conversation** — the demo is hardcoded to Alice ↔ Bob. Extend with a `userId` system for multiple users.

---

## License

MIT

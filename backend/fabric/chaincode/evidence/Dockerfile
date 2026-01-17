FROM golang:1.21-alpine AS builder

WORKDIR /go/src/github.com/chainguard/chaincode/evidence
COPY . .

RUN go mod download
RUN CGO_ENABLED=0 GOOS=linux go build -o chaincode .

FROM alpine:3.18
COPY --from=builder /go/src/github.com/chainguard/chaincode/evidence/chaincode /chaincode

EXPOSE 9999
CMD ["/chaincode"]

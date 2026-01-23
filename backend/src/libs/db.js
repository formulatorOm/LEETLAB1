import {PrismaClient} from "@prisma/client";


const globalForPrisma = globalThis;
//prisma new instance is made....
export const db = globalForPrisma.prisma || new PrismaClient();
if(process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;


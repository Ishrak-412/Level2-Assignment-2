import bcrypt from "bcrypt"

const hashPassword = async(plainPassword : string)=>{

    return bcrypt.hash(plainPassword, 10)

}

const compareHash = async(plainPassword : string, hashPassword: string)=>{
    return await bcrypt.compare(plainPassword, hashPassword)
}

export const passwordHelper = {
    hashPassword,
    compareHash
} 
